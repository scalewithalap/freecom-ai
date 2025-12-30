import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Helper to check if string is a valid UUID
function isUUID(str: string): boolean {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  return uuidRegex.test(str);
}

// GET /api/products/[slug]/versions - Public API to get version history
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const supabase = createServerSupabaseClient();
    const { userId } = await auth();

    // Resolve product ID from slug or use directly if UUID
    let productId = slug;
    if (!isUUID(slug)) {
      const { data: product } = await (supabase as any)
        .from("products")
        .select("id")
        .eq("slug", slug)
        .single();

      if (!product) {
        return NextResponse.json(
          { error: "Product not found" },
          { status: 404 }
        );
      }
      productId = product.id;
    }

    // Get all released versions for this product (public changelog)
    const { data: versions, error } = await (supabase as any)
      .from("product_versions")
      .select(
        "id, version_number, version_label, changelog, is_current, is_major_update, released_at, file_size_bytes"
      )
      .eq("product_id", productId)
      .order("released_at", { ascending: false });

    if (error) throw error;

    // If user is authenticated, check if they have an update available
    let hasUpdate = false;
    let customerVersion = null;

    if (userId) {
      // Get customer ID
      const { data: customer } = await (supabase as any)
        .from("customers")
        .select("id")
        .eq("clerk_id", userId)
        .single();

      if (customer) {
        // Check if customer has purchased this product
        const { data: purchase } = await (supabase as any)
          .from("purchases")
          .select("id")
          .eq("customer_id", customer.id)
          .eq("product_id", productId)
          .single();

        if (purchase) {
          // Get customer's last downloaded version
          const { data: customerVersionData } = await (supabase as any)
            .from("customer_product_versions")
            .select("version_id, product_versions(version_number)")
            .eq("customer_id", customer.id)
            .eq("product_id", productId)
            .single();

          if (customerVersionData) {
            customerVersion =
              customerVersionData.product_versions?.version_number;

            // Check if there's a newer version
            const currentVersion = versions?.find(
              (v: { is_current: boolean }) => v.is_current
            );
            if (
              currentVersion &&
              customerVersionData.version_id !== currentVersion.id
            ) {
              hasUpdate = true;
            }
          } else {
            // Customer has never downloaded - they have an update available
            hasUpdate = versions && versions.length > 0;
          }
        }
      }
    }

    // Find current version
    const currentVersion = versions?.find(
      (v: { is_current: boolean }) => v.is_current
    );

    return NextResponse.json({
      success: true,
      versions: versions || [],
      currentVersion: currentVersion || null,
      hasUpdate,
      customerVersion,
    });
  } catch (error) {
    console.error("Error fetching product versions:", error);
    return NextResponse.json(
      { error: "Failed to fetch versions" },
      { status: 500 }
    );
  }
}
