/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/chat/[conversationId] - Get messages for a conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId } = await params;
    const supabase = createServerSupabaseClient();

    // Get customer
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

    // Verify conversation belongs to customer
    const { data: conversation } = await (supabase as any)
      .from("support_conversations")
      .select("*")
      .eq("id", conversationId)
      .eq("customer_id", customer.id)
      .single();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Get messages with attachments
    const { data: messages, error } = await (supabase as any)
      .from("support_messages")
      .select(
        `
        *,
        support_attachments (*)
      `
      )
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching messages:", error);
      return NextResponse.json(
        { error: "Failed to fetch messages" },
        { status: 500 }
      );
    }

    // Mark admin messages as read
    await (supabase as any)
      .from("support_messages")
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq("conversation_id", conversationId)
      .eq("sender_type", "admin")
      .eq("is_read", false);

    return NextResponse.json({ conversation, messages });
  } catch (error) {
    console.error("Error in chat messages API:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST /api/chat/[conversationId] - Send a message
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { conversationId } = await params;
    const body = await request.json();
    const { content, attachmentIds } = body;

    if (!content?.trim()) {
      return NextResponse.json(
        { error: "Message content is required" },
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

    // Verify conversation belongs to customer
    const { data: conversation } = await (supabase as any)
      .from("support_conversations")
      .select("*")
      .eq("id", conversationId)
      .eq("customer_id", customer.id)
      .single();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Create message
    const { data: message, error } = await (supabase as any)
      .from("support_messages")
      .insert({
        conversation_id: conversationId,
        sender_type: "customer",
        sender_id: userId,
        sender_name: customer.email?.split("@")[0] || "Customer",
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

    // Link attachments to message if provided
    if (attachmentIds && attachmentIds.length > 0) {
      await (supabase as any)
        .from("support_attachments")
        .update({ message_id: message.id })
        .in("id", attachmentIds);
    }

    // Reopen conversation if it was closed
    if (conversation.status === "closed") {
      await (supabase as any)
        .from("support_conversations")
        .update({ status: "open" })
        .eq("id", conversationId);
    }

    return NextResponse.json({ message });
  } catch (error) {
    console.error("Error sending message:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
