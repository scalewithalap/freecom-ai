import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { validateLimit } from "@/lib/validation";

export type NotificationType =
  | "order_update"
  | "review_reply"
  | "promo"
  | "system"
  | "download_ready"
  | "referral";

interface CreateNotificationBody {
  userId?: string; // Required for admin-created notifications
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}

// GET /api/notifications - Get user's notifications
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const unreadOnly = url.searchParams.get("unread") === "true";
    const limit = validateLimit(url.searchParams.get("limit"), 20, 100);

    const supabase = createServerSupabaseClient();

    let query = (supabase as any)
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    if (unreadOnly) {
      query = query.eq("is_read", false);
    }

    const { data: notifications, error } = await query;

    if (error) throw error;

    // Get unread count
    const { count: unreadCount } = await (supabase as any)
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    return NextResponse.json({
      notifications: notifications || [],
      unreadCount: unreadCount || 0,
    });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    return NextResponse.json(
      { error: "Failed to fetch notifications" },
      { status: 500 }
    );
  }
}

// POST /api/notifications - Create a notification (system/admin use)
export async function POST(req: NextRequest) {
  try {
    const { userId: authUserId } = await auth();
    const body: CreateNotificationBody = await req.json();
    const { userId, type, title, message, link } = body;

    // Target user ID - either from body (admin) or authenticated user
    const targetUserId = userId || authUserId;

    if (!targetUserId) {
      return NextResponse.json({ error: "User ID required" }, { status: 400 });
    }

    if (!type || !title || !message) {
      return NextResponse.json(
        { error: "Missing required fields: type, title, message" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: notification, error } = await (supabase as any)
      .from("notifications")
      .insert({
        user_id: targetUserId,
        type,
        title,
        message,
        link,
        is_read: false,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ notification }, { status: 201 });
  } catch (error) {
    console.error("Error creating notification:", error);
    return NextResponse.json(
      { error: "Failed to create notification" },
      { status: 500 }
    );
  }
}

// PUT /api/notifications - Mark notifications as read
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { notificationIds, markAll } = body;

    const supabase = createServerSupabaseClient();

    if (markAll) {
      // Mark all as read
      const { error } = await (supabase as any)
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .eq("is_read", false);

      if (error) throw error;
    } else if (notificationIds && Array.isArray(notificationIds)) {
      // Mark specific notifications as read
      const { error } = await (supabase as any)
        .from("notifications")
        .update({ is_read: true })
        .eq("user_id", userId)
        .in("id", notificationIds);

      if (error) throw error;
    } else {
      return NextResponse.json(
        { error: "Either notificationIds array or markAll: true required" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating notifications:", error);
    return NextResponse.json(
      { error: "Failed to update notifications" },
      { status: 500 }
    );
  }
}

// DELETE /api/notifications - Delete notifications
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(req.url);
    const notificationId = url.searchParams.get("id");
    const deleteAll = url.searchParams.get("all") === "true";

    const supabase = createServerSupabaseClient();

    if (deleteAll) {
      const { error } = await (supabase as any)
        .from("notifications")
        .delete()
        .eq("user_id", userId);

      if (error) throw error;
    } else if (notificationId) {
      const { error } = await (supabase as any)
        .from("notifications")
        .delete()
        .eq("id", notificationId)
        .eq("user_id", userId);

      if (error) throw error;
    } else {
      return NextResponse.json(
        { error: "Notification ID or all=true required" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting notifications:", error);
    return NextResponse.json(
      { error: "Failed to delete notifications" },
      { status: 500 }
    );
  }
}
