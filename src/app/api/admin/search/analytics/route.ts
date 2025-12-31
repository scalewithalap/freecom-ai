import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Helper: Get popular searches from database
async function getPopularSearches(days: number, limit: number) {
  const supabase = createServerSupabaseClient();
  const cutoff = new Date(
    Date.now() - days * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data } = await (supabase as any)
    .from("search_queries")
    .select("query")
    .gte("created_at", cutoff)
    .not("is_zero_result", "eq", true);

  if (!data) return [];

  // Count occurrences
  const counts: Record<string, number> = {};
  data.forEach((item: { query: string }) => {
    const q = item.query.toLowerCase().trim();
    counts[q] = (counts[q] || 0) + 1;
  });

  return Object.entries(counts)
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// Helper: Get zero-result searches from database
async function getZeroResultSearches(days: number, limit: number) {
  const supabase = createServerSupabaseClient();
  const cutoff = new Date(
    Date.now() - days * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data } = await (supabase as any)
    .from("search_queries")
    .select("query")
    .gte("created_at", cutoff)
    .eq("is_zero_result", true);

  if (!data) return [];

  // Count occurrences
  const counts: Record<string, number> = {};
  data.forEach((item: { query: string }) => {
    const q = item.query.toLowerCase().trim();
    counts[q] = (counts[q] || 0) + 1;
  });

  return Object.entries(counts)
    .map(([query, count]) => ({ query, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

// GET /api/admin/search/analytics - Get search analytics for admin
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
    const days = parseInt(searchParams.get("days") || "30");

    const supabase = createServerSupabaseClient();

    // Get popular searches
    const popularSearches = await getPopularSearches(days, 20);

    // Get zero-result searches
    const zeroResultSearches = await getZeroResultSearches(days, 20);

    // Get search volume over time
    const { data: volumeData } = await (supabase as any)
      .from("search_queries")
      .select("created_at")
      .gte(
        "created_at",
        new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
      )
      .order("created_at");

    // Group by date
    const volumeByDate: Record<string, number> = {};
    (volumeData || []).forEach((item: { created_at: string }) => {
      const date = item.created_at.split("T")[0];
      volumeByDate[date] = (volumeByDate[date] || 0) + 1;
    });

    // Get total stats
    const { count: totalSearches } = await (supabase as any)
      .from("search_queries")
      .select("*", { count: "exact", head: true })
      .gte(
        "created_at",
        new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
      );

    const { count: zeroResultCount } = await (supabase as any)
      .from("search_queries")
      .select("*", { count: "exact", head: true })
      .eq("is_zero_result", true)
      .gte(
        "created_at",
        new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
      );

    const { count: clickCount } = await (supabase as any)
      .from("search_clicks")
      .select("*", { count: "exact", head: true })
      .gte(
        "clicked_at",
        new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
      );

    const clickThroughRate = totalSearches
      ? (((clickCount || 0) / totalSearches) * 100).toFixed(1)
      : "0";
    const zeroResultRate = totalSearches
      ? (((zeroResultCount || 0) / totalSearches) * 100).toFixed(1)
      : "0";

    return NextResponse.json({
      stats: {
        totalSearches: totalSearches || 0,
        zeroResultSearches: zeroResultCount || 0,
        totalClicks: clickCount || 0,
        clickThroughRate: parseFloat(clickThroughRate),
        zeroResultRate: parseFloat(zeroResultRate),
      },
      popularSearches,
      zeroResultSearches,
      volumeByDate: Object.entries(volumeByDate).map(([date, count]) => ({
        date,
        count,
      })),
      timeRange: days,
    });
  } catch (error) {
    console.error("Error getting search analytics:", error);
    return NextResponse.json(
      { error: "Failed to get analytics" },
      { status: 500 }
    );
  }
}
