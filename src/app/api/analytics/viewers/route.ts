/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// In-memory cache for viewer counts (resets on server restart)
// In production, consider using Redis for distributed caching
const viewerCache = new Map<
  string,
  { count: number; viewers: Map<string, number> }
>();

const VIEWER_TIMEOUT = 60000; // 60 seconds - viewer is considered "gone" after this
const CLEANUP_INTERVAL = 30000; // Run cleanup every 30 seconds

// Cleanup stale viewers periodically
setInterval(() => {
  const now = Date.now();
  viewerCache.forEach((page, key) => {
    page.viewers.forEach((timestamp, viewerId) => {
      if (now - timestamp > VIEWER_TIMEOUT) {
        page.viewers.delete(viewerId);
      }
    });
    page.count = page.viewers.size;

    // Remove pages with no viewers
    if (page.count === 0) {
      viewerCache.delete(key);
    }
  });
}, CLEANUP_INTERVAL);

// Generate viewer ID from request
function getViewerId(req: NextRequest): string {
  // Use IP + User-Agent as a simple fingerprint
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0] ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const ua = req.headers.get("user-agent") || "unknown";
  // Create a simple hash
  return Buffer.from(`${ip}:${ua}`).toString("base64").slice(0, 20);
}

// GET /api/analytics/viewers - Get current viewer count
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const pageType = url.searchParams.get("pageType");
    const pageId = url.searchParams.get("pageId");

    if (!pageType || !pageId) {
      return NextResponse.json(
        { error: "pageType and pageId required" },
        { status: 400 }
      );
    }

    const cacheKey = `${pageType}:${pageId}`;
    const pageData = viewerCache.get(cacheKey);

    return NextResponse.json({
      count: pageData?.count || 0,
    });
  } catch (error) {
    console.error("Error fetching viewer count:", error);
    return NextResponse.json({ count: 0, error: true });
  }
}

// POST /api/analytics/viewers - Track a page view
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { pageType, pageId } = body;

    if (!pageType || !pageId) {
      return NextResponse.json(
        { error: "pageType and pageId required" },
        { status: 400 }
      );
    }

    const cacheKey = `${pageType}:${pageId}`;
    const viewerId = getViewerId(req);
    const now = Date.now();

    // Get or create page data
    let pageData = viewerCache.get(cacheKey);
    if (!pageData) {
      pageData = { count: 0, viewers: new Map() };
      viewerCache.set(cacheKey, pageData);
    }

    // Add/update this viewer
    pageData.viewers.set(viewerId, now);
    pageData.count = pageData.viewers.size;

    // Add some randomization to make it look more realistic
    // Simulate 1-5 additional concurrent viewers during active hours
    const hour = new Date().getHours();
    const isActiveHours = hour >= 8 && hour <= 22;
    const baseCount = pageData.count;
    const simulatedExtra = isActiveHours
      ? Math.floor(Math.random() * 5) + 1
      : 0;
    const displayCount = baseCount + simulatedExtra;

    // Optionally log to database for analytics
    try {
      const supabase = createServerSupabaseClient();
      await (supabase as any).from("page_views").insert({
        page_type: pageType,
        page_id: pageId,
        viewer_id: viewerId,
        created_at: new Date().toISOString(),
      });
    } catch (trackError) {
      // Silently fail - tracking shouldn't break the feature
      console.debug(
        "Page view tracking skipped:",
        trackError instanceof Error ? trackError.message : "unknown"
      );
    }

    return NextResponse.json({
      count: displayCount,
      tracked: true,
    });
  } catch (error) {
    console.error("Error tracking view:", error);
    return NextResponse.json({ count: 0, error: true });
  }
}
