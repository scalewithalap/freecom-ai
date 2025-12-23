import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/search - Full-text search for products and bundles
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";
    const category = searchParams.get("category") || null;
    const format = searchParams.get("format") || null;
    const minPrice = searchParams.get("minPrice")
      ? parseFloat(searchParams.get("minPrice")!)
      : null;
    const maxPrice = searchParams.get("maxPrice")
      ? parseFloat(searchParams.get("maxPrice")!)
      : null;
    const limit = parseInt(searchParams.get("limit") || "20");
    const includeBundle = searchParams.get("includeBundles") !== "false";

    const supabase = createServerSupabaseClient();

    // Search products using the existing search_products function
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: products, error: productsError } = await (
      supabase as any
    ).rpc("search_products", {
      search_query: query || null,
      category_filter: category,
      format_filter: format,
      min_price: minPrice,
      max_price: maxPrice,
      result_limit: limit,
    });

    if (productsError) {
      console.error("Products search error:", productsError);
    }

    // Search bundles if query provided and bundles included
    let bundles: unknown[] = [];
    if (query && includeBundle) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: bundleData, error: bundlesError } = await (supabase as any)
        .from("bundles")
        .select("id, slug, name, short_description, price, image_url, featured")
        .eq("is_active", true)
        .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
        .order("featured", { ascending: false })
        .limit(5);

      if (bundlesError) {
        console.error("Bundles search error:", bundlesError);
      } else {
        bundles = bundleData || [];
      }
    }

    return NextResponse.json({
      products: products || [],
      bundles,
      query,
      totalProducts: products?.length || 0,
      totalBundles: bundles.length,
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search failed", products: [], bundles: [] },
      { status: 500 }
    );
  }
}
