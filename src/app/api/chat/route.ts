/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/chat - Get user's conversations
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get customer ID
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

    // Check if user is premium subscriber
    const { data: subscription } = await (supabase as any)
      .from("subscriptions")
      .select("status")
      .eq("customer_id", customer.id)
      .eq("status", "active")
      .single();

    if (!subscription) {
      return NextResponse.json(
        { error: "Premium subscription required" },
        { status: 403 }
      );
    }

    // Get conversations
    const { data: conversations, error } = await (supabase as any)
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

    if (error) {
      console.error("Error fetching conversations:", error);
      return NextResponse.json(
        { error: "Failed to fetch conversations" },
        { status: 500 }
      );
    }

    // Get last message and unread count for each conversation
    const conversationsWithMeta = conversations.map((conv: any) => {
      const messages = conv.support_messages || [];
      const unreadCount = messages.filter(
        (m: any) => !m.is_read && m.sender_type === "admin"
      ).length;
      const lastMessage = messages[0] || null;

      return {
        ...conv,
        unreadCount,
        lastMessage,
        support_messages: undefined,
      };
    });

    return NextResponse.json({ conversations: conversationsWithMeta });
  } catch (error) {
    console.error("Error in chat API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/chat - Create new conversation
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { subject, message } = body;

    if (!message?.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id, email")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Check premium subscription
    const { data: subscription } = await (supabase as any)
      .from("subscriptions")
      .select("status")
      .eq("customer_id", customer.id)
      .eq("status", "active")
      .single();

    if (!subscription) {
      return NextResponse.json(
        { error: "Premium subscription required" },
        { status: 403 }
      );
    }

    // Create conversation
    const { data: conversation, error: convError } = await (supabase as any)
      .from("support_conversations")
      .insert({
        customer_id: customer.id,
        subject: subject || "Support Request",
        status: "open",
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
    const { data: newMessage, error: msgError } = await (supabase as any)
      .from("support_messages")
      .insert({
        conversation_id: conversation.id,
        sender_type: "customer",
        sender_id: userId,
        sender_name: customer.email?.split("@")[0] || "Customer",
        content: message,
      })
      .select()
      .single();

    if (msgError) {
      console.error("Error creating message:", msgError);
      return NextResponse.json(
        { error: "Failed to create message" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      conversation,
      message: newMessage,
    });
  } catch (error) {
    console.error("Error creating conversation:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
