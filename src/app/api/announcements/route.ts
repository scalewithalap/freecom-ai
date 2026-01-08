import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { validateLimit } from "@/lib/validation";

// GET /api/announcements - Get announcements for current user
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const limit = validateLimit(searchParams.get("limit"), 20, 100);
    const unreadOnly = searchParams.get("unread") === "true";
    const category = searchParams.get("category");

    const supabase = createServerSupabaseClient();

    // Check if user is a premium subscriber
    let isPremiumUser = false;

    if (userId) {
      // Get customer by clerk_id
      const { data: customer } = await (supabase as any)
        .from("customers")
        .select("id")
        .eq("clerk_id", userId)
        .single();

      if (customer) {
        // Check for active subscription
        const { data: subscription } = await (supabase as any)
          .from("subscriptions")
          .select("status")
          .eq("customer_id", customer.id)
          .single();

        if (
          subscription &&
          ["active", "trialing", "past_due"].includes(subscription.status)
        ) {
          isPremiumUser = true;
        }
      }
    }

    // Build query for active, published announcements
    let query = (supabase as any)
      .from("announcements")
      .select("*")
      .eq("is_active", true)
      .lte("publish_at", new Date().toISOString())
      .order("is_pinned", { ascending: false })
      .order("priority", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(limit);

    // Add expiration filter
    query = query.or(
      `expires_at.is.null,expires_at.gt.${new Date().toISOString()}`
    );

    // Category filter
    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    const { data: announcements, error } = await query;

    if (error) throw error;

    // Filter announcements by target_audience
    // Guests (not logged in) can only see "all" audience announcements
    // Logged-in users see based on their subscription status
    const filteredByAudience = (announcements || []).filter(
      (a: { target_audience: string }) => {
        // If not logged in, only show "all" announcements
        if (!userId) {
          return a.target_audience === "all";
        }

        // Logged-in user filtering
        switch (a.target_audience) {
          case "all":
            return true; // All logged-in users can see
          case "premium":
            return isPremiumUser; // Only premium users can see
          case "free":
            return !isPremiumUser; // Only free users can see
          default:
            return true; // Default to showing (backwards compatibility)
        }
      }
    );

    // If user is logged in, get their read status
    let reads: string[] = [];
    if (userId) {
      const { data: readData } = await (supabase as any)
        .from("announcement_reads")
        .select("announcement_id")
        .eq("user_id", userId);

      reads = (readData || []).map(
        (r: { announcement_id: string }) => r.announcement_id
      );
    }

    // Combine announcements with read status
    const announcementsWithStatus = filteredByAudience.map(
      (a: { id: string; [key: string]: unknown }) => ({
        ...a,
        is_read: reads.includes(a.id),
      })
    );

    // Filter unread if requested
    const filteredAnnouncements = unreadOnly
      ? announcementsWithStatus.filter((a: { is_read: boolean }) => !a.is_read)
      : announcementsWithStatus;

    // Count unread
    const unreadCount = announcementsWithStatus.filter(
      (a: { is_read: boolean }) => !a.is_read
    ).length;

    return NextResponse.json({
      announcements: filteredAnnouncements,
      unreadCount,
    });
  } catch (error) {
    console.error("Error fetching announcements:", error);
    return NextResponse.json(
      { error: "Failed to fetch announcements" },
      { status: 500 }
    );
  }
}

// PUT /api/announcements - Mark announcement as read
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { announcementId, markAll } = body;

    const supabase = createServerSupabaseClient();

    if (markAll) {
      // Get all unread announcements
      const { data: announcements } = await (supabase as any)
        .from("announcements")
        .select("id")
        .eq("is_active", true)
        .lte("publish_at", new Date().toISOString());

      // Get existing reads
      const { data: existingReads } = await (supabase as any)
        .from("announcement_reads")
        .select("announcement_id")
        .eq("user_id", userId);

      const existingIds = (existingReads || []).map(
        (r: { announcement_id: string }) => r.announcement_id
      );
      const newReads = (announcements || [])
        .filter((a: { id: string }) => !existingIds.includes(a.id))
        .map((a: { id: string }) => ({
          announcement_id: a.id,
          user_id: userId,
        }));

      if (newReads.length > 0) {
        await (supabase as any).from("announcement_reads").insert(newReads);
      }
    } else if (announcementId) {
      // Mark single announcement as read
      await (supabase as any).from("announcement_reads").upsert(
        {
          announcement_id: announcementId,
          user_id: userId,
        },
        { onConflict: "announcement_id,user_id" }
      );
    } else {
      return NextResponse.json(
        { error: "announcementId or markAll required" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking announcement as read:", error);
    return NextResponse.json(
      { error: "Failed to mark as read" },
      { status: 500 }
    );
  }
}
