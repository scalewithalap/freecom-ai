import { NextRequest, NextResponse } from "next/server";
import { bulkRecalculateSegments } from "@/lib/segmentation";

/**
 * Customer Segmentation Cron Job
 *
 * This endpoint should be called daily (or hourly) to:
 * 1. Recalculate RFM scores for all customers
 * 2. Update CLV calculations
 * 3. Auto-assign segment tiers and tags
 *
 * Configure this in your cron service (e.g., Vercel Cron, Railway, etc.)
 * Example cron: 0 2 * * * (daily at 2 AM)
 */
export async function GET(req: NextRequest) {
  try {
    // Verify cron secret for security
    const authHeader = req.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    // Allow if no secret configured (dev mode) or secret matches
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("[Cron] Starting customer segmentation recalculation...");
    const startTime = Date.now();

    const result = await bulkRecalculateSegments();

    const duration = Date.now() - startTime;
    console.log(
      `[Cron] Customer segmentation complete. Processed: ${result.processed}, Errors: ${result.errors}, Duration: ${duration}ms`
    );

    return NextResponse.json({
      success: true,
      message: "Customer segmentation recalculation complete",
      processed: result.processed,
      errors: result.errors,
      durationMs: duration,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Cron] Customer segmentation error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Segmentation recalculation failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Also support POST for manual triggers from admin
export async function POST(req: NextRequest) {
  return GET(req);
}
