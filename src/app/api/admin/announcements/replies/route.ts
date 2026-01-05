import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/admin/announcements/replies - Get all replies for all announcements
export async function GET(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const announcementId = searchParams.get("announcementId");
    const unreadOnly = searchParams.get("unread") === "true";

    const supabase = createServerSupabaseClient();

    let query = (supabase as any)
      .from("announcement_replies")
      .select(
        `
        *,
        announcement:announcements(id, title, category)
      `
      )
      .order("created_at", { ascending: false });

    if (announcementId) {
      query = query.eq("announcement_id", announcementId);
    }

    if (unreadOnly) {
      query = query.eq("is_read_by_admin", false);
    }

    const { data: replies, error } = await query;

    if (error) throw error;

    // Get unread count
    const { count: unreadCount } = await (supabase as any)
      .from("announcement_replies")
      .select("id", { count: "exact", head: true })
      .eq("is_read_by_admin", false);

    return NextResponse.json({
      replies: replies || [],
      unreadCount: unreadCount || 0,
    });
  } catch (error) {
    console.error("Error fetching replies:", error);
    return NextResponse.json(
      { error: "Failed to fetch replies" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/announcements/replies - Mark reply as read / respond
export async function PUT(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { replyId, markAsRead, adminResponse } = body;

    if (!replyId) {
      return NextResponse.json({ error: "Reply ID required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const updateData: Record<string, unknown> = {};

    if (markAsRead !== undefined) {
      updateData.is_read_by_admin = markAsRead;
    }

    if (adminResponse !== undefined) {
      updateData.admin_response = adminResponse;
      updateData.responded_at = new Date().toISOString();
      updateData.responded_by = adminContext.email || "admin";
      updateData.is_read_by_admin = true;
    }

    const { data: reply, error } = await (supabase as any)
      .from("announcement_replies")
      .update(updateData)
      .eq("id", replyId)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ reply });
  } catch (error) {
    console.error("Error updating reply:", error);
    return NextResponse.json(
      { error: "Failed to update reply" },
      { status: 500 }
    );
  }
}
