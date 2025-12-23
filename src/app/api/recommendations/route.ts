import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/recommendations - Get product recommendations
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "related";
    const productId = searchParams.get("productId");
    const bundleId = searchParams.get("bundleId");
    const cartIds =
      searchParams.get("cartIds")?.split(",").filter(Boolean) || [];
    const recentIds =
      searchParams.get("recentIds")?.split(",").filter(Boolean) || [];
    const limit = parseInt(searchParams.get("limit") || "4");

    const supabase = createServerSupabaseClient();

    switch (type) {
      case "related": {
        // Get related products (same category)
        if (!productId) {
          return NextResponse.json({ products: [] });
        }

        // First get the product's category
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: product } = await (supabase as any)
          .from("products")
          .select("category")
          .eq("id", productId)
          .single();

        if (!product) {
          return NextResponse.json({ products: [] });
        }

        // Get other products in same category
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: related } = await (supabase as any)
          .from("products")
          .select(
            "id, slug, name, short_description, price, original_price, image_url, category_label, format_label, featured"
          )
          .eq("is_active", true)
          .eq("category", product.category)
          .neq("id", productId)
          .order("featured", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(limit);

        return NextResponse.json({ products: related || [] });
      }

      case "relatedBundles": {
        // Get related bundles (other bundles, excluding current)
        if (!bundleId) {
          return NextResponse.json({ bundles: [] });
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: bundles } = await (supabase as any)
          .from("bundles")
          .select(
            "id, slug, name, short_description, price, image_url, featured"
          )
          .eq("is_active", true)
          .neq("id", bundleId)
          .order("featured", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(limit);

        return NextResponse.json({ bundles: bundles || [] });
      }

      case "frequentlyBought": {
        // Get frequently bought together products
        // For now, return popular products from different categories
        if (!productId) {
          return NextResponse.json({ products: [] });
        }

        // Get the current product's category
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: product } = await (supabase as any)
          .from("products")
          .select("category")
          .eq("id", productId)
          .single();

        // Get products from different categories (complementary items)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: complementary } = await (supabase as any)
          .from("products")
          .select(
            "id, slug, name, short_description, price, original_price, image_url, category_label, format_label, featured"
          )
          .eq("is_active", true)
          .neq("id", productId)
          .neq("category", product?.category || "")
          .eq("featured", true)
          .order("created_at", { ascending: false })
          .limit(limit);

        return NextResponse.json({ products: complementary || [] });
      }

      case "crossSell": {
        // Get cross-sell products based on cart items
        if (cartIds.length === 0) {
          return NextResponse.json({ products: [] });
        }

        // Get categories of items in cart
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: cartProducts } = await (supabase as any)
          .from("products")
          .select("category")
          .in("id", cartIds);

        const cartCategories = [
          ...new Set(
            (cartProducts || []).map((p: { category: string }) => p.category)
          ),
        ];

        // Get products from different categories that are popular
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: crossSell } = await (supabase as any)
          .from("products")
          .select(
            "id, slug, name, short_description, price, original_price, image_url, category_label, format_label, featured"
          )
          .eq("is_active", true)
          .not("id", "in", `(${cartIds.join(",")})`)
          .not("category", "in", `(${cartCategories.join(",")})`)
          .order("featured", { ascending: false })
          .order("bestseller", { ascending: false })
          .limit(limit);

        return NextResponse.json({ products: crossSell || [] });
      }

      case "recentlyViewed": {
        // Get products by IDs from recently viewed
        if (recentIds.length === 0) {
          return NextResponse.json({ products: [] });
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: recent } = await (supabase as any)
          .from("products")
          .select(
            "id, slug, name, short_description, price, original_price, image_url, category_label, format_label, featured"
          )
          .eq("is_active", true)
          .in("id", recentIds)
          .limit(limit);

        return NextResponse.json({ products: recent || [] });
      }

      case "popular": {
        // Get popular/featured products
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: popular } = await (supabase as any)
          .from("products")
          .select(
            "id, slug, name, short_description, price, original_price, image_url, category_label, format_label, featured"
          )
          .eq("is_active", true)
          .or("featured.eq.true,bestseller.eq.true")
          .order("featured", { ascending: false })
          .limit(limit);

        return NextResponse.json({ products: popular || [] });
      }

      default:
        return NextResponse.json(
          { error: "Invalid recommendation type" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Recommendations error:", error);
    return NextResponse.json(
      { error: "Failed to get recommendations", products: [] },
      { status: 500 }
    );
  }
}
