/**
 * Email Download URL Generation
 *
 * Generates time-limited signed URLs for order confirmation emails.
 * These URLs allow direct downloading without requiring login.
 */

import { createClient } from "@supabase/supabase-js";

// Initialize Supabase with service role for signed URL generation
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// URL expiry time for email downloads (24 hours)
const EMAIL_DOWNLOAD_EXPIRY_SECONDS = 24 * 60 * 60;

/**
 * Generate a signed download URL for email inclusion
 *
 * @param productId - The product ID to generate a download URL for
 * @returns Object with signed URL and expiry info, or null if not available
 */
export async function generateEmailDownloadUrl(productId: string): Promise<{
  url: string;
  expiresAt: Date;
  expiryHours: number;
} | null> {
  try {
    // Get product download URL
    const { data: product } = await supabase
      .from("products")
      .select("download_url, name")
      .eq("id", productId)
      .single();

    if (!product?.download_url) {
      console.error(`No download URL found for product ${productId}`);
      return null;
    }

    const downloadUrl = product.download_url;

    // If external URL, return as-is (no signing needed)
    if (downloadUrl.startsWith("http")) {
      return {
        url: downloadUrl,
        expiresAt: new Date(Date.now() + EMAIL_DOWNLOAD_EXPIRY_SECONDS * 1000),
        expiryHours: 24,
      };
    }

    // For Supabase storage files, generate signed URL
    const filePath = downloadUrl.replace("/downloads/", "");

    const { data: signedUrlData, error } = await supabase.storage
      .from("products")
      .createSignedUrl(filePath, EMAIL_DOWNLOAD_EXPIRY_SECONDS);

    if (error || !signedUrlData) {
      console.error(`Error creating signed URL for ${productId}:`, error);
      // Fallback: return the account page download link
      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL || "https://zeroheadache.co";
      return {
        url: `${siteUrl}/account?download=${productId}`,
        expiresAt: new Date(Date.now() + EMAIL_DOWNLOAD_EXPIRY_SECONDS * 1000),
        expiryHours: 24,
      };
    }

    return {
      url: signedUrlData.signedUrl,
      expiresAt: new Date(Date.now() + EMAIL_DOWNLOAD_EXPIRY_SECONDS * 1000),
      expiryHours: 24,
    };
  } catch (error) {
    console.error(
      `Error generating email download URL for ${productId}:`,
      error
    );
    return null;
  }
}

/**
 * Generate signed download URLs for multiple products
 *
 * @param productIds - Array of product IDs
 * @returns Map of productId to signed URL info
 */
export async function generateEmailDownloadUrls(
  productIds: string[]
): Promise<Map<string, { url: string; expiresAt: Date; expiryHours: number }>> {
  const results = new Map<
    string,
    { url: string; expiresAt: Date; expiryHours: number }
  >();

  await Promise.all(
    productIds.map(async (productId) => {
      const urlInfo = await generateEmailDownloadUrl(productId);
      if (urlInfo) {
        results.set(productId, urlInfo);
      }
    })
  );

  return results;
}

/**
 * Get order items with signed download URLs for email
 *
 * @param orderId - The order ID to get items for
 * @returns Array of items with signed download URLs
 */
export async function getOrderItemsWithSignedUrls(orderId: string): Promise<
  Array<{
    productId: string;
    name: string;
    price: number;
    downloadUrl: string;
    expiresAt: Date;
  }>
> {
  try {
    // Get order items
    const { data: orderItems } = await supabase
      .from("order_items")
      .select("product_id, product_name, price")
      .eq("order_id", orderId);

    if (!orderItems || orderItems.length === 0) {
      return [];
    }

    // Generate signed URLs for all items
    const productIds = orderItems.map((item) => item.product_id);
    const downloadUrls = await generateEmailDownloadUrls(productIds);

    // Combine order items with download URLs
    return orderItems.map((item) => {
      const urlInfo = downloadUrls.get(item.product_id);
      const siteUrl =
        process.env.NEXT_PUBLIC_SITE_URL || "https://zeroheadache.co";

      return {
        productId: item.product_id,
        name: item.product_name,
        price: Number(item.price),
        downloadUrl:
          urlInfo?.url || `${siteUrl}/account?download=${item.product_id}`,
        expiresAt:
          urlInfo?.expiresAt || new Date(Date.now() + 24 * 60 * 60 * 1000),
      };
    });
  } catch (error) {
    console.error(
      `Error getting order items with signed URLs for ${orderId}:`,
      error
    );
    return [];
  }
}
