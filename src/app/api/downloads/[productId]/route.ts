import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// ============================================================================
// CONFIGURATION - Abuse Prevention Settings
// ============================================================================

// Default download limit per product per user
const DEFAULT_DOWNLOAD_LIMIT = 50;

// Maximum unique IPs allowed per purchase (prevents link sharing)
const MAX_UNIQUE_IPS_PER_PURCHASE = 5;

// Rate limiting: max downloads per IP within time window
const RATE_LIMIT_DOWNLOADS_PER_HOUR = 10;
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
    // GET DOWNLOAD URL
    // ========================================================================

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

      return NextResponse.json({
        success: true,
        downloadUrl: orderItem.download_url,
        productName: orderItem.product_name,
        downloadCount: downloadCount + 1,
        downloadLimit,
        downloadsRemaining:
          downloadLimit !== null ? downloadLimit - (downloadCount + 1) : null,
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

  await supabase.from("purchases").update(updateData).eq("id", purchaseId);
}
