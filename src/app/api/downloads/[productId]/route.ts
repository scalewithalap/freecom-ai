import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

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
    const { data: purchase } = await supabase
      .from("purchases")
      .select("*")
      .eq("customer_id", customer.id)
      .eq("product_id", productId)
      .single();

    if (!purchase) {
      return NextResponse.json(
        { error: "Product not purchased" },
        { status: 403 }
      );
    }

    if (!purchase.order_id) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Get the CURRENT download URL from products table (ensures lifetime updates)
    // When admin updates product file, users automatically get the new version
    const { data: product } = await supabase
      .from("products")
      .select("download_url, name")
      .eq("id", productId)
      .single();

    if (!product || !product.download_url) {
      // Fallback to order_items if product not found (legacy support)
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

      // Update downloaded_at timestamp
      await supabase
        .from("purchases")
        .update({ downloaded_at: new Date().toISOString() })
        .eq("id", purchase.id);

      return NextResponse.json({
        success: true,
        downloadUrl: orderItem.download_url,
        productName: orderItem.product_name,
      });
    }

    // For files stored in Supabase Storage, generate a signed URL
    // The download_url should be the path in the bucket (e.g., "products/file.pdf")
    const filePath = product.download_url.replace("/downloads/", "");

    // Check if this is a Supabase storage path
    if (
      filePath.startsWith("products/") ||
      !product.download_url.startsWith("http")
    ) {
      const { data: signedUrlData, error: signedUrlError } =
        await supabase.storage.from("products").createSignedUrl(filePath, 3600); // 1 hour expiry

      if (signedUrlError || !signedUrlData) {
        console.error("Error generating signed URL:", signedUrlError);
        // Fall back to the stored URL
        return NextResponse.json({
          success: true,
          downloadUrl: product.download_url,
          productName: product.name,
        });
      }

      // Update downloaded_at timestamp
      await supabase
        .from("purchases")
        .update({ downloaded_at: new Date().toISOString() })
        .eq("id", purchase.id);

      return NextResponse.json({
        success: true,
        downloadUrl: signedUrlData.signedUrl,
        productName: product.name,
      });
    }

    // For external URLs, return as-is
    // Update downloaded_at timestamp
    await supabase
      .from("purchases")
      .update({ downloaded_at: new Date().toISOString() })
      .eq("id", purchase.id);

    return NextResponse.json({
      success: true,
      downloadUrl: product.download_url,
      productName: product.name,
    });
  } catch (error) {
    console.error("Error generating download URL:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
