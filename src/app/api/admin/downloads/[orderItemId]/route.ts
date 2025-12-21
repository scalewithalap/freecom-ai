/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderItemId: string }> }
) {
  try {
    const adminContext = await verifyAdmin();
    if (!adminContext || !adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { orderItemId } = await params;
    const supabase = createServerSupabaseClient();

    // Get the order item's download URL
    const { data: orderItem, error } = await (supabase as any)
      .from("order_items")
      .select("download_url, product_name")
      .eq("id", orderItemId)
      .single();

    if (error || !orderItem) {
      return NextResponse.json(
        { error: "Order item not found" },
        { status: 404 }
      );
    }

    if (!orderItem.download_url) {
      return NextResponse.json(
        { error: "No download URL available" },
        { status: 404 }
      );
    }

    const downloadUrl = orderItem.download_url;
    console.log("Admin download - download_url:", downloadUrl);

    // If it's already an external URL (http/https), return it directly
    if (
      downloadUrl.startsWith("http://") ||
      downloadUrl.startsWith("https://")
    ) {
      return NextResponse.json({
        success: true,
        downloadUrl: downloadUrl,
        productName: orderItem.product_name,
      });
    }

    // Use the EXACT same logic as the customer download API
    // The download_url should be the path in the bucket (e.g., "products/file.pdf" or "downloads/file.pdf")
    const filePath = downloadUrl.replace("/downloads/", "");

    console.log("Trying file path:", filePath);

    // Try to generate signed URL - same approach as customer API
    const { data: signedUrlData, error: signedUrlError } =
      await supabase.storage.from("products").createSignedUrl(filePath, 3600); // 1 hour expiry

    if (signedUrlError || !signedUrlData) {
      console.error("Error generating signed URL:", signedUrlError);

      // Try alternate paths
      const altPaths = [
        downloadUrl, // original as-is
        downloadUrl.replace("downloads/", ""), // without downloads/ prefix
        `downloads/${filePath}`, // with downloads/ folder in bucket
      ];

      for (const altPath of altPaths) {
        console.log("Trying alternate path:", altPath);
        const { data: altData, error: altError } = await supabase.storage
          .from("products")
          .createSignedUrl(altPath, 3600);

        if (!altError && altData) {
          console.log("Success with path:", altPath);
          return NextResponse.json({
            success: true,
            downloadUrl: altData.signedUrl,
            productName: orderItem.product_name,
          });
        }
      }

      return NextResponse.json({
        success: false,
        error: "File not found in storage at any path",
        downloadUrl: null,
        productName: orderItem.product_name,
      });
    }

    return NextResponse.json({
      success: true,
      downloadUrl: signedUrlData.signedUrl,
      productName: orderItem.product_name,
    });
  } catch (error) {
    console.error("Error generating admin download URL:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
