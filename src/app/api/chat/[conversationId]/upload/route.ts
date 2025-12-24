/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/chat/[conversationId]/upload - Upload attachment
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
    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json(
        { error: "File size exceeds 10MB limit" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer and verify conversation ownership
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

    const { data: conversation } = await (supabase as any)
      .from("support_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("customer_id", customer.id)
      .single();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Generate unique file path
    const fileExt = file.name.split(".").pop();
    const fileName = `${conversationId}/${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExt}`;

    // Upload to Supabase Storage
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const { error: uploadError } = await supabase.storage
      .from("chat-attachments")
      .upload(fileName, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("Error uploading file:", uploadError);
      return NextResponse.json(
        { error: "Failed to upload file" },
        { status: 500 }
      );
    }

    // Create attachment record (will be linked to message when sent)
    const { data: attachment, error: dbError } = await (supabase as any)
      .from("support_attachments")
      .insert({
        message_id: null, // Will be linked when message is sent
        file_name: file.name,
        file_type: file.type,
        file_size: file.size,
        storage_path: fileName,
      })
      .select()
      .single();

    if (dbError) {
      console.error("Error creating attachment record:", dbError);
      return NextResponse.json(
        { error: "Failed to save attachment" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      attachment: {
        id: attachment.id,
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size,
      },
    });
  } catch (error) {
    console.error("Error uploading attachment:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET /api/chat/[conversationId]/upload - Get signed URL for attachment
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
    const url = new URL(request.url);
    const attachmentId = url.searchParams.get("attachmentId");

    if (!attachmentId) {
      return NextResponse.json(
        { error: "Attachment ID required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Verify access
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

    const { data: conversation } = await (supabase as any)
      .from("support_conversations")
      .select("id")
      .eq("id", conversationId)
      .eq("customer_id", customer.id)
      .single();

    if (!conversation) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
    }

    // Get attachment
    const { data: attachment } = await (supabase as any)
      .from("support_attachments")
      .select("storage_path, file_name")
      .eq("id", attachmentId)
      .single();

    if (!attachment) {
      return NextResponse.json(
        { error: "Attachment not found" },
        { status: 404 }
      );
    }

    // Generate signed URL
    const { data: signedUrl, error } = await supabase.storage
      .from("chat-attachments")
      .createSignedUrl(attachment.storage_path, 3600);

    if (error) {
      console.error("Error generating signed URL:", error);
      return NextResponse.json(
        { error: "Failed to get download URL" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      url: signedUrl.signedUrl,
      fileName: attachment.file_name,
    });
  } catch (error) {
    console.error("Error getting attachment URL:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
