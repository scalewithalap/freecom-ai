import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/search - Unified search for Products, Bundles, and Blog Articles
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q")?.trim() || "";
    const limit = Math.min(parseInt(searchParams.get("limit") || "10"), 20);

    if (!query) {
      return NextResponse.json({
        products: [],
        bundles: [],
        blogPosts: [],
        query: "",
      });
    }

    const supabase = createServerSupabaseClient();
    const searchPattern = `%${query}%`;

    // Parallel search across all entities
    const [productsResult, bundlesResult, blogResult] = await Promise.all([
      // Search Products
      supabase
        .from("products")
        .select(
          "id, slug, name, short_description, price, image_url, category, category_label"
        )
        .eq("is_active", true)
        .or(
          `name.ilike.${searchPattern},short_description.ilike.${searchPattern},category_label.ilike.${searchPattern}`
        )
        .order("featured", { ascending: false })
        .order("bestseller", { ascending: false })
        .limit(limit),

      // Search Bundles
      supabase
        .from("bundles")
        .select("id, slug, name, short_description, price, image_url")
        .eq("is_active", true)
        .or(
          `name.ilike.${searchPattern},short_description.ilike.${searchPattern}`
        )
        .order("featured", { ascending: false })
        .limit(5),

      // Search Blog Posts
      supabase
        .from("blog_posts")
        .select("id, slug, title, excerpt, featured_image, category")
        .eq("is_published", true)
        .or(
          `title.ilike.${searchPattern},excerpt.ilike.${searchPattern},category.ilike.${searchPattern}`
        )
        .order("published_at", { ascending: false })
        .limit(5),
    ]);

    // Handle errors gracefully
    if (productsResult.error) {
      console.error("Products search error:", productsResult.error);
    }
    if (bundlesResult.error) {
      console.error("Bundles search error:", bundlesResult.error);
    }
    if (blogResult.error) {
      console.error("Blog search error:", blogResult.error);
    }

    return NextResponse.json({
      products: productsResult.data || [],
      bundles: bundlesResult.data || [],
      blogPosts: blogResult.data || [],
      query,
      totalResults:
        (productsResult.data?.length || 0) +
        (bundlesResult.data?.length || 0) +
        (blogResult.data?.length || 0),
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search failed", products: [], bundles: [], blogPosts: [] },
      { status: 500 }
    );
  }
}
