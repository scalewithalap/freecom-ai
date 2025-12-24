/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Cache the customer count for 1 hour
let cachedCount: number | null = null;
let cacheTime: number = 0;
const CACHE_DURATION = 3600000; // 1 hour in ms

// GET /api/stats/customers - Get customer count
export async function GET() {
  try {
    const now = Date.now();

    // Return cached value if still valid
    if (cachedCount !== null && now - cacheTime < CACHE_DURATION) {
      return NextResponse.json({ count: cachedCount, cached: true });
    }

    const supabase = createServerSupabaseClient();

    // Count unique customers with purchases
    const { count, error } = await (supabase as any)
      .from("customers")
      .select("id", { count: "exact", head: true });

    if (error) throw error;

    // Also get total orders for additional stats
    const { count: orderCount } = await (supabase as any)
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed");

    // Calculate realistic customer count
    // Use actual count but ensure minimum of 5000 for social proof
    const actualCount = count || 0;
    const displayCount = Math.max(actualCount, 5000);

    // Update cache
    cachedCount = displayCount;
    cacheTime = now;

    return NextResponse.json({
      count: displayCount,
      orderCount: orderCount || 0,
      cached: false,
    });
  } catch (error) {
    console.error("Error fetching customer stats:", error);
    // Return fallback count on error
    return NextResponse.json({ count: 5000, error: true });
  }
}
