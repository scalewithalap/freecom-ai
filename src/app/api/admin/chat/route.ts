import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ADMIN_EMAILS =
  process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",").map((email) =>
    email.trim().toLowerCase()
  ) || [];

async function isAdmin(userId: string): Promise<boolean> {
  try {
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const email = user.emailAddresses[0]?.emailAddress?.toLowerCase();
    return email ? ADMIN_EMAILS.includes(email) : false;
  } catch {
    return false;
  }
}

// GET /api/admin/chat - Get all conversations for admin
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await isAdmin(userId))) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const supabase = createServerSupabaseClient();
    const url = new URL(request.url);
    const status = url.searchParams.get("status") || "all";

    let query = (supabase as any)
      .from("support_conversations")
      .select(
        `
        *,
        customers (
          id,
          email,
          clerk_id
        ),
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
      .order("last_message_at", { ascending: false });

    if (status !== "all") {
      query = query.eq("status", status);
    }

    const { data: conversations, error } = await query;

    if (error) {
      console.error("Error fetching conversations:", error);
      return NextResponse.json(
        { error: "Failed to fetch conversations" },
        { status: 500 }
      );
    }

    // Add metadata
    const conversationsWithMeta = conversations.map((conv: any) => {
      const messages = conv.support_messages || [];
      const unreadCount = messages.filter(
        (m: any) => !m.is_read && m.sender_type === "customer"
      ).length;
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

    return NextResponse.json({ conversations: conversationsWithMeta });
  } catch (error) {
    console.error("Error in admin chat API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/admin/chat - Admin reply to conversation OR start new conversation
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await isAdmin(userId))) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { action, conversationId, customerId, content, subject } = body;

    const supabase = createServerSupabaseClient();

    // Get admin name
    let adminName = "Support Team";
    try {
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      adminName =
        user.firstName ||
        user.emailAddresses[0]?.emailAddress?.split("@")[0] ||
        "Support Team";
    } catch {
      // Use default
    }

    // Handle starting a new conversation (admin-initiated)
    if (action === "startConversation") {
      if (!customerId || !content?.trim()) {
        return NextResponse.json(
          { error: "Customer ID and content are required" },
          { status: 400 }
        );
      }

      // Create conversation
      const { data: conversation, error: convError } = await (supabase as any)
        .from("support_conversations")
        .insert({
          customer_id: customerId,
          subject: subject || "Message from Support",
          status: "pending",
          priority: "normal",
          assigned_admin_id: userId,
          last_message_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (convError) {
        console.error("Error creating conversation:", convError);
        return NextResponse.json(
          { error: "Failed to create conversation" },
          { status: 500 }
        );
      }

      // Create first message
      const { data: message, error: msgError } = await (supabase as any)
        .from("support_messages")
        .insert({
          conversation_id: conversation.id,
          sender_type: "admin",
          sender_id: userId,
          sender_name: adminName,
          content,
        })
        .select()
        .single();

      if (msgError) {
        console.error("Error creating message:", msgError);
        return NextResponse.json(
          { error: "Failed to send message" },
          { status: 500 }
        );
      }

      return NextResponse.json({ conversation, message });
    }

    // Default: Reply to existing conversation
    if (!conversationId || !content?.trim()) {
      return NextResponse.json(
        { error: "Conversation ID and content are required" },
        { status: 400 }
      );
    }

    // Create message
    const { data: message, error } = await (supabase as any)
      .from("support_messages")
      .insert({
        conversation_id: conversationId,
        sender_type: "admin",
        sender_id: userId,
        sender_name: adminName,
        content,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating message:", error);
      return NextResponse.json(
        { error: "Failed to send message" },
        { status: 500 }
      );
    }

    // Update conversation status and last_message_at
    await (supabase as any)
      .from("support_conversations")
      .update({
        status: "pending",
        assigned_admin_id: userId,
        last_message_at: new Date().toISOString(),
      })
      .eq("id", conversationId);

    return NextResponse.json({ message });
  } catch (error) {
    console.error("Error sending admin message:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/chat - Update conversation status
export async function PATCH(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await isAdmin(userId))) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { conversationId, status, priority } = body;

    if (!conversationId) {
      return NextResponse.json(
        { error: "Conversation ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const updateData: any = {};
    if (status) updateData.status = status;
    if (priority) updateData.priority = priority;
    if (status === "closed") updateData.closed_at = new Date().toISOString();

    const { error } = await (supabase as any)
      .from("support_conversations")
      .update(updateData)
      .eq("id", conversationId);

    if (error) {
      console.error("Error updating conversation:", error);
      return NextResponse.json(
        { error: "Failed to update conversation" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating conversation:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
