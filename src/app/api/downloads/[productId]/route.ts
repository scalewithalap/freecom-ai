import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  checkDownloadRateLimit,
  recordDownloadAttempt,
  formatTimeUntilReset,
} from "@/lib/download-rate-limit";

// ============================================================================
// CONFIGURATION - Abuse Prevention Settings
// ============================================================================

// Default download limit per product per user (lifetime per product)
const DEFAULT_DOWNLOAD_LIMIT = 100;

// Maximum unique IPs allowed per purchase (prevents link sharing)
const MAX_UNIQUE_IPS_PER_PURCHASE = 5;

// Global user rate limit: 12 downloads per 24 hours (across ALL products)
const GLOBAL_RATE_LIMIT_PER_24H = 12;

// Legacy IP rate limiting (still used as secondary protection)
const RATE_LIMIT_DOWNLOADS_PER_HOUR = 20; // Increased since we have global limit
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour

// ============================================================================
// TYPES
// ============================================================================

interface PurchaseWithDownloadTracking {
  id: string;
  customer_id: string;
  product_id: string;
  order_id: string | null;
  downloaded_at: string | null;
  created_at: string;
  download_count?: number;
  download_limit?: number | null;
  download_expires_at?: string | null; // Expiry timestamp for download access
  last_download_ip?: string | null;
  download_ips?: string[] | null; // Array of unique IPs that have downloaded
  download_timestamps?: string[] | null; // Array of download timestamps for rate limiting
}

// In-memory rate limiting store (for production, use Redis)
const ipRateLimitStore = new Map<
  string,
  { count: number; resetTime: number }
>();

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if IP is rate limited
 */
function isIpRateLimited(ip: string): {
  limited: boolean;
  retryAfter?: number;
} {
  const now = Date.now();
  const record = ipRateLimitStore.get(ip);

  if (!record) {
    return { limited: false };
  }

  // Reset if window has passed
  if (now > record.resetTime) {
    ipRateLimitStore.delete(ip);
    return { limited: false };
  }

  if (record.count >= RATE_LIMIT_DOWNLOADS_PER_HOUR) {
    const retryAfter = Math.ceil((record.resetTime - now) / 1000);
    return { limited: true, retryAfter };
  }

  return { limited: false };
}

/**
 * Increment IP rate limit counter
 */
function incrementIpRateLimit(ip: string): void {
  const now = Date.now();
  const record = ipRateLimitStore.get(ip);

  if (!record || now > record.resetTime) {
    ipRateLimitStore.set(ip, {
      count: 1,
      resetTime: now + RATE_LIMIT_WINDOW_MS,
    });
  } else {
    record.count++;
  }
}

/**
 * Check if new IP would exceed unique IP limit
 */
function wouldExceedIpLimit(
  currentIps: string[] | null | undefined,
  newIp: string
): boolean {
  if (!currentIps || currentIps.length === 0) {
    return false; // First IP is always allowed
  }

  // Check if IP is already in the list
  if (currentIps.includes(newIp)) {
    return false; // Existing IP is allowed
  }

  // Check if adding new IP would exceed limit
  return currentIps.length >= MAX_UNIQUE_IPS_PER_PURCHASE;
}

/**
 * Get client IP from request headers
 */
function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") || // Cloudflare
    "unknown"
  );
}

// ============================================================================
// MAIN HANDLER
// ============================================================================

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ productId: string }> }
) {
  try {
    const { userId } = await auth();
    const { productId } = await params;

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get client IP early for rate limiting
    const clientIp = getClientIp(request);

    // Check IP rate limit first (before any DB queries)
    const rateLimitCheck = isIpRateLimited(clientIp);
    if (rateLimitCheck.limited) {
      return NextResponse.json(
        {
          error: "Too many download requests",
          message: `You have exceeded the download rate limit. Please try again in ${rateLimitCheck.retryAfter} seconds.`,
          retryAfter: rateLimitCheck.retryAfter,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(rateLimitCheck.retryAfter),
          },
        }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer
    const { data: customer } = await supabase
      .from("customers")
      .select("*")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // ========================================================================
    // GLOBAL USER RATE LIMIT CHECK (12 downloads per 24 hours)
    // ========================================================================
    const globalRateLimit = await checkDownloadRateLimit(customer.id);
    if (!globalRateLimit.allowed) {
      const retryTime = globalRateLimit.resetAt
        ? formatTimeUntilReset(globalRateLimit.resetAt)
        : "later";
      return NextResponse.json(
        {
          error: "Download limit reached",
          message: `You have reached the maximum of ${GLOBAL_RATE_LIMIT_PER_24H} downloads per 24 hours. Your limit resets in ${retryTime}.`,
          remainingDownloads: 0,
          totalInWindow: globalRateLimit.totalInWindow,
          resetAt: globalRateLimit.resetAt?.toISOString(),
        },
        {
          status: 429,
          headers: {
            "Retry-After": globalRateLimit.resetAt
              ? String(
                  Math.ceil(
                    (globalRateLimit.resetAt.getTime() - Date.now()) / 1000
                  )
                )
              : "3600",
          },
        }
      );
    }

    // Verify user has purchased this product
    const { data: purchaseData } = await supabase
      .from("purchases")
      .select("*")
      .eq("customer_id", customer.id)
      .eq("product_id", productId)
      .single();

    const purchase = purchaseData as PurchaseWithDownloadTracking | null;

    if (!purchase) {
      return NextResponse.json(
        { error: "Product not purchased" },
        { status: 403 }
      );
    }

    if (!purchase.order_id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // ========================================================================
    // DOWNLOAD EXPIRY CHECK
    // ========================================================================
    if (purchase.download_expires_at) {
      const expiryDate = new Date(purchase.download_expires_at);
      if (expiryDate < new Date()) {
        return NextResponse.json(
          {
            error: "Download access expired",
            message: `Your download access for this product expired on ${expiryDate.toLocaleDateString()}. Please contact support if you need to renew access.`,
            expiredAt: purchase.download_expires_at,
          },
          { status: 403 }
        );
      }
    }

    // ========================================================================
    // ABUSE PREVENTION CHECKS
    // ========================================================================

    const downloadCount = purchase.download_count ?? 0;
    const downloadLimit = purchase.download_limit ?? DEFAULT_DOWNLOAD_LIMIT;
    const existingIps = purchase.download_ips ?? [];

    // Check 1: Total download limit
    if (downloadLimit !== null && downloadCount >= downloadLimit) {
      return NextResponse.json(
        {
          error: "Download limit reached",
          message: `You have reached the maximum download limit of ${downloadLimit} for this product. Please contact support if you need additional downloads.`,
          downloadCount,
          downloadLimit,
        },
        { status: 429 }
      );
    }

    // Check 2: Unique IP limit (prevents link sharing)
    if (wouldExceedIpLimit(existingIps, clientIp)) {
      return NextResponse.json(
        {
          error: "IP limit exceeded",
          message: `This product has been downloaded from too many different devices/locations. If this is unexpected, please contact support.`,
          ipCount: existingIps.length,
          maxIps: MAX_UNIQUE_IPS_PER_PURCHASE,
        },
        { status: 403 }
      );
    }

    // ========================================================================
    // GET DOWNLOAD URL (with version support)
    // ========================================================================

    // Try to get current version first
    let currentVersionId: string | null = null;
    const { data: currentVersion } = await (supabase as any)
      .from("product_versions")
      .select("id, download_url")
      .eq("product_id", productId)
      .eq("is_current", true)
      .single();

    if (currentVersion) {
      currentVersionId = currentVersion.id;
    }

    const { data: product } = await supabase
      .from("products")
      .select("download_url, name")
      .eq("id", productId)
      .single();

    if (!product || !product.download_url) {
      // Fallback to order_items
      const { data: orderItem } = await supabase
        .from("order_items")
        .select("download_url, product_name")
        .eq("order_id", purchase.order_id)
        .eq("product_id", productId)
        .single();

      if (!orderItem) {
        return NextResponse.json(
          { error: "Download not found" },
          { status: 404 }
        );
      }

      // Update tracking and increment rate limit
      await updateDownloadTracking(
        supabase,
        purchase.id,
        downloadCount,
        existingIps,
        clientIp
      );
      incrementIpRateLimit(clientIp);

      // Record global download attempt for 24hr rate limiting
      await recordDownloadAttempt(
        customer.id,
        productId,
        clientIp,
        request.headers.get("user-agent") || undefined
      );

      return NextResponse.json({
        success: true,
        downloadUrl: orderItem.download_url,
        productName: orderItem.product_name,
        downloadCount: downloadCount + 1,
        downloadLimit,
        downloadsRemaining:
          downloadLimit !== null ? downloadLimit - (downloadCount + 1) : null,
        globalRateLimit: {
          remaining: globalRateLimit.remainingDownloads - 1,
          resetAt: globalRateLimit.resetAt?.toISOString(),
        },
      });
    }

    // Generate signed URL for Supabase storage files
    const filePath = product.download_url.replace("/downloads/", "");
    let finalDownloadUrl = product.download_url;

    if (
      filePath.startsWith("products/") ||
      !product.download_url.startsWith("http")
    ) {
      const { data: signedUrlData, error: signedUrlError } =
        await supabase.storage.from("products").createSignedUrl(filePath, 3600);

      if (!signedUrlError && signedUrlData) {
        finalDownloadUrl = signedUrlData.signedUrl;
      }
    }

    // Update tracking and increment rate limit
    await updateDownloadTracking(
      supabase,
      purchase.id,
      downloadCount,
      existingIps,
      clientIp
    );
    incrementIpRateLimit(clientIp);

    // Record global download attempt for 24hr rate limiting
    await recordDownloadAttempt(
      customer.id,
      productId,
      clientIp,
      request.headers.get("user-agent") || undefined
    );

    // Track which version the customer downloaded
    if (currentVersionId) {
      await updateCustomerProductVersion(
        supabase,
        customer.id,
        productId,
        currentVersionId
      );
    }

    return NextResponse.json({
      success: true,
      downloadUrl: finalDownloadUrl,
      productName: product.name,
      downloadCount: downloadCount + 1,
      downloadLimit,
      downloadsRemaining:
        downloadLimit !== null ? downloadLimit - (downloadCount + 1) : null,
      ipCount: existingIps.includes(clientIp)
        ? existingIps.length
        : existingIps.length + 1,
      maxIps: MAX_UNIQUE_IPS_PER_PURCHASE,
      globalRateLimit: {
        remaining: globalRateLimit.remainingDownloads - 1,
        resetAt: globalRateLimit.resetAt?.toISOString(),
      },
    });
  } catch (error) {
    console.error("Error generating download URL:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ============================================================================
// DATABASE UPDATE HELPER
// ============================================================================

async function updateDownloadTracking(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  purchaseId: string,
  currentCount: number,
  existingIps: string[],
  newIp: string
): Promise<void> {
  // Add new IP if not already in list
  const updatedIps = existingIps.includes(newIp)
    ? existingIps
    : [...existingIps, newIp];

  const updateData: Record<string, unknown> = {
    downloaded_at: new Date().toISOString(),
    download_count: currentCount + 1,
    last_download_ip: newIp,
    download_ips: updatedIps,
  };

  await (supabase as any).from("purchases").update(updateData).eq("id", purchaseId);
}

// ============================================================================
// VERSION TRACKING HELPER
// ============================================================================

async function updateCustomerProductVersion(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  customerId: string,
  productId: string,
  versionId: string
): Promise<void> {
  try {
    // Upsert the customer's product version (update if exists, insert if not)
    await (supabase as any).from("customer_product_versions").upsert(
      {
        customer_id: customerId,
        product_id: productId,
        version_id: versionId,
        downloaded_at: new Date().toISOString(),
      },
      {
        onConflict: "customer_id,product_id",
      }
    );
  } catch (error) {
    // Non-critical error - log but don't fail the download
    console.error("Error tracking customer version:", error);
  }
}
