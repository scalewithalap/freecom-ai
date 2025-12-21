import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getEmailStats } from "@/lib/email";

// GET /api/admin/email/subscribers - Get all email subscribers
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const supabase = createServerSupabaseClient();

    // Get subscribers with pagination
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: subscribers, error } = await (supabase as any)
      .from("email_subscribers")
      .select("*")
      .order("subscribed_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    // Get stats
    const stats = await getEmailStats();

    return NextResponse.json({
      subscribers: subscribers || [],
      stats,
    });
  } catch (error) {
    console.error("Error fetching subscribers:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscribers" },
      { status: 500 }
    );
  }
}
