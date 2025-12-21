import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/downloads/bulk - Get signed URLs for all purchased products
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { productIds } = body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      return NextResponse.json(
        { error: "Product IDs required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer
    const { data: customer } = await supabase
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Verify user has purchased these products
    const { data: purchases } = await supabase
      .from("purchases")
      .select("product_id, order_id")
      .eq("customer_id", customer.id)
      .in("product_id", productIds);

    if (!purchases || purchases.length === 0) {
      return NextResponse.json(
        { error: "No purchases found" },
        { status: 404 }
      );
    }

    // Get download URLs for each purchased product
    const downloads = await Promise.all(
      purchases
        .filter((purchase) => purchase.order_id !== null)
        .map(async (purchase) => {
          // Get order item for download URL
          const { data: orderItem } = await supabase
            .from("order_items")
            .select("download_url, product_name")
            .eq("order_id", purchase.order_id!)
            .eq("product_id", purchase.product_id)
            .single();

          if (!orderItem) {
            return null;
          }

          const filePath =
            orderItem.download_url?.replace("/downloads/", "") || "";

          // Try to generate signed URL for Supabase Storage files
          if (
            filePath.startsWith("products/") ||
            !orderItem.download_url?.startsWith("http")
          ) {
            const { data: signedUrlData } = await supabase.storage
              .from("products")
              .createSignedUrl(filePath, 3600);

            if (signedUrlData?.signedUrl) {
              return {
                productId: purchase.product_id,
                productName: orderItem.product_name,
                downloadUrl: signedUrlData.signedUrl,
              };
            }
          }

          // Fallback to stored URL
          return {
            productId: purchase.product_id,
            productName: orderItem.product_name,
            downloadUrl: orderItem.download_url,
          };
        })
    );

    const validDownloads = downloads.filter((d) => d !== null);

    // Update downloaded_at timestamp for these purchases
    await supabase
      .from("purchases")
      .update({ downloaded_at: new Date().toISOString() })
      .eq("customer_id", customer.id)
      .in("product_id", productIds);

    return NextResponse.json({
      success: true,
      downloads: validDownloads,
      count: validDownloads.length,
    });
  } catch (error) {
    console.error("Error generating bulk download URLs:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
