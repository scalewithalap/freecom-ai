import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/customer/chat - Get user's conversations and unread count
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get customer record
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({ conversations: [], unreadCount: 0 });
    }

    const url = new URL(request.url);
    const conversationId = url.searchParams.get("conversationId");

    // If specific conversation requested, return messages
    if (conversationId) {
      // Verify ownership
      const { data: conv } = await (supabase as any)
        .from("support_conversations")
        .select("id")
        .eq("id", conversationId)
        .eq("customer_id", customer.id)
        .single();

      if (!conv) {
        return NextResponse.json(
          { error: "Conversation not found" },
          { status: 404 }
        );
      }

      const { data: messages } = await (supabase as any)
        .from("support_messages")
        .select("*")
        .eq("conversation_id", conversationId)
        .order("created_at", { ascending: true });

      return NextResponse.json({ messages: messages || [] });
    }

    // Return all conversations with metadata
    const { data: conversations } = await (supabase as any)
      .from("support_conversations")
      .select(
        `
        *,
        support_messages (
          id,
          content,
          sender_type,
          sender_name,
          is_read,
          created_at
        )
      `
      )
      .eq("customer_id", customer.id)
      .order("last_message_at", { ascending: false });

    // Calculate unread count (admin messages not read by customer)
    let totalUnread = 0;
    const conversationsWithMeta = (conversations || []).map((conv: any) => {
      const messages = conv.support_messages || [];
      const unreadCount = messages.filter(
        (m: any) => !m.is_read && m.sender_type === "admin"
      ).length;
      totalUnread += unreadCount;

      const lastMessage = messages.sort(
        (a: any, b: any) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0];

      return {
        ...conv,
        unreadCount,
        lastMessage,
        support_messages: undefined,
      };
    });

    return NextResponse.json({
      conversations: conversationsWithMeta,
      unreadCount: totalUnread,
    });
  } catch (error) {
    console.error("Error fetching customer chat:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/customer/chat - Customer sends a reply
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get Clerk user details
    const clerkClient = await import("@clerk/nextjs/server").then((m) =>
      m.clerkClient()
    );
    const clerkUser = await clerkClient.users.getUser(userId);
    const userEmail = clerkUser.emailAddresses[0]?.emailAddress;

    // Get customer record - try by clerk_id first, then by email as fallback
    let { data: customer } = await (supabase as any)
      .from("customers")
      .select("id, email")
      .eq("clerk_id", userId)
      .single();

    // If not found by clerk_id, try by email and update clerk_id
    if (!customer && userEmail) {
      const { data: customerByEmail } = await (supabase as any)
        .from("customers")
        .select("id, email")
        .eq("email", userEmail)
        .single();

      if (customerByEmail) {
        // Update the clerk_id for future lookups
        await (supabase as any)
          .from("customers")
          .update({ clerk_id: userId })
          .eq("id", customerByEmail.id);
        customer = customerByEmail;
      }
    }

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { conversationId, content } = body;

    if (!conversationId || !content?.trim()) {
      return NextResponse.json(
        { error: "Conversation ID and content are required" },
        { status: 400 }
      );
    }

    // Verify conversation belongs to customer
    const { data: conv, error: convError } = await (supabase as any)
      .from("support_conversations")
      .select("id, status")
      .eq("id", conversationId)
      .eq("customer_id", customer.id)
      .single();

    if (convError) {
      console.error("Conversation lookup error:", convError, {
        conversationId,
        customerId: customer.id,
      });
    }

    if (!conv) {
      return NextResponse.json(
        { error: `Conversation not found or doesn't belong to you` },
        { status: 404 }
      );
    }

    // Get customer display name from email
    const customerName = customer.email?.split("@")[0] || "Customer";

    // Create message
    const { data: message, error } = await (supabase as any)
      .from("support_messages")
      .insert({
        conversation_id: conversationId,
        sender_type: "customer",
        sender_id: customer.id,
        sender_name: customerName,
        content,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating message:", error);
      return NextResponse.json(
        { error: `Failed to send message: ${error.message}` },
        { status: 500 }
      );
    }

    // Update conversation
    await (supabase as any)
      .from("support_conversations")
      .update({
        status: "open",
        last_message_at: new Date().toISOString(),
      })
      .eq("id", conversationId);

    return NextResponse.json({ message });
  } catch (error) {
    console.error("Error sending customer message:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH /api/customer/chat - Mark messages as read
export async function PATCH(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get customer record
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { conversationId } = body;

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID is required" },
        { status: 400 }
      );
    }

    // Verify conversation belongs to customer
    const { data: conv } = await (supabase as any)
      .from("support_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("customer_id", customer.id)
      .single();

    if (!conv) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Mark all admin messages in this conversation as read
    const { error } = await (supabase as any)
      .from("support_messages")
      .update({ is_read: true })
      .eq("conversation_id", conversationId)
      .eq("sender_type", "admin")
      .eq("is_read", false);

    if (error) {
      console.error("Error marking messages as read:", error);
      return NextResponse.json(
        { error: "Failed to mark as read" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in mark as read:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
