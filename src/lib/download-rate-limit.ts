import { createServerSupabaseClient } from "@/lib/supabase/server";

// Rate limit configuration
const DOWNLOAD_LIMIT = 12; // Max downloads per window
const WINDOW_HOURS = 24; // Rolling window in hours

export interface RateLimitResult {
  allowed: boolean;
  remainingDownloads: number;
  resetAt: Date | null;
  totalInWindow: number;
}

/**
 * Check if a user can perform a download and how many remain
 * Uses a 24-hour rolling window with a limit of 12 downloads
 */
export async function checkDownloadRateLimit(
  customerId: string
): Promise<RateLimitResult> {
  const supabase = createServerSupabaseClient();

  // Get downloads in the last 24 hours
  const windowStart = new Date();
  windowStart.setHours(windowStart.getHours() - WINDOW_HOURS);

  const { data: attempts, error } = await (supabase as any)
    .from("download_attempts")
    .select("id, downloaded_at")
    .eq("customer_id", customerId)
    .gte("downloaded_at", windowStart.toISOString())
    .order("downloaded_at", { ascending: true });

  if (error) {
    console.error("Error checking download rate limit:", error);
    // Fail open - allow download if we can't check
    return {
      allowed: true,
      remainingDownloads: DOWNLOAD_LIMIT,
      resetAt: null,
      totalInWindow: 0,
    };
  }

  const totalInWindow = attempts?.length || 0;
  const remainingDownloads = Math.max(0, DOWNLOAD_LIMIT - totalInWindow);
  const allowed = totalInWindow < DOWNLOAD_LIMIT;

  // Calculate when the oldest download expires (if at limit)
  let resetAt: Date | null = null;
  if (!allowed && attempts && attempts.length > 0) {
    const oldestDownload = new Date(attempts[0].downloaded_at);
    resetAt = new Date(
      oldestDownload.getTime() + WINDOW_HOURS * 60 * 60 * 1000
    );
  }

  return {
    allowed,
    remainingDownloads,
    resetAt,
    totalInWindow,
  };
}

/**
 * Record a download attempt for rate limiting purposes
 */
export async function recordDownloadAttempt(
  customerId: string,
  productId: string,
  ipAddress?: string,
  userAgent?: string
): Promise<boolean> {
  const supabase = createServerSupabaseClient();

  const { error } = await (supabase as any).from("download_attempts").insert({
    customer_id: customerId,
    product_id: productId,
    ip_address: ipAddress || null,
    user_agent: userAgent || null,
  });

  if (error) {
    console.error("Error recording download attempt:", error);
    return false;
  }

  return true;
}

/**
 * Get formatted time until next download is available
 */
export function formatTimeUntilReset(resetAt: Date): string {
  const now = new Date();
  const diffMs = resetAt.getTime() - now.getTime();

  if (diffMs <= 0) return "now";

  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}
