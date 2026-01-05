import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// POST /api/announcements/[id]/reply - Submit reply to announcement
export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const params = await context.params;
    const announcementId = params.id;
    const body = await req.json();
    const { content } = body;

    if (!content || content.trim().length === 0) {
      return NextResponse.json(
        { error: "Reply content is required" },
        { status: 400 }
      );
    }

    // Get user info
    const user = await currentUser();
    const userEmail = user?.emailAddresses?.[0]?.emailAddress || "";
    const userName = user?.firstName
      ? `${user.firstName} ${user.lastName || ""}`.trim()
      : userEmail.split("@")[0];

    const supabase = createServerSupabaseClient();

    // Verify announcement exists
    const { data: announcement, error: fetchError } = await (supabase as any)
      .from("announcements")
      .select("id, title")
      .eq("id", announcementId)
      .single();

    if (fetchError || !announcement) {
      return NextResponse.json(
        { error: "Announcement not found" },
        { status: 404 }
      );
    }

    // Create reply
    const { data: reply, error } = await (supabase as any)
      .from("announcement_replies")
      .insert({
        announcement_id: announcementId,
        user_id: userId,
        user_email: userEmail,
        user_name: userName,
        content: content.trim(),
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ reply }, { status: 201 });
  } catch (error) {
    console.error("Error creating reply:", error);
    return NextResponse.json(
      { error: "Failed to submit reply" },
      { status: 500 }
    );
  }
}

// GET /api/announcements/[id]/reply - Get replies (for current user)
export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const params = await context.params;
    const announcementId = params.id;

    const supabase = createServerSupabaseClient();

    const { data: replies, error } = await (supabase as any)
      .from("announcement_replies")
      .select("*")
      .eq("announcement_id", announcementId)
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    return NextResponse.json({ replies: replies || [] });
  } catch (error) {
    console.error("Error fetching replies:", error);
    return NextResponse.json(
      { error: "Failed to fetch replies" },
      { status: 500 }
    );
  }
}
