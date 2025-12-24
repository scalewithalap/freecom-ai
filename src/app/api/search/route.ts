import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";
import {
  trackSearchQuery,
  updateUserSearchHistory,
  getSearchFacets,
  getUserPreferences,
} from "@/lib/search";
import {
  validateLimit,
  validatePrice,
  sanitizeSearchQuery,
} from "@/lib/validation";

interface FuzzySearchResult {
  id: string;
  slug: string;
  name: string;
  description: string;
  short_description: string;
  price: number;
  original_price: number;
  category: string;
  category_label: string;
  format: string;
  format_label: string;
  image_url: string;
  featured: boolean;
  bestseller: boolean;
  relevance_score: number;
  match_type: string;
}

// GET /api/search - Full-text + fuzzy search for products and bundles
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = sanitizeSearchQuery(searchParams.get("q"));
    const category = searchParams.get("category") || null;
    const format = searchParams.get("format") || null;
    const minPrice = validatePrice(searchParams.get("minPrice"));
    const maxPrice = validatePrice(searchParams.get("maxPrice"));
    const limit = validateLimit(searchParams.get("limit"), 20, 50);
    const includeBundle = searchParams.get("includeBundles") !== "false";
    const includeFacets = searchParams.get("facets") === "true";
    const source = searchParams.get("source") || "search_page";

    const supabase = createServerSupabaseClient();

    // Get user ID for personalization and tracking
    let userId: string | null = null;
    let userPreferences: { categories: string[] } | null = null;
    try {
      const { userId: clerkUserId } = await auth();
      if (clerkUserId) {
        const { data: customer } = await (supabase as any)
          .from("customers")
          .select("id")
          .eq("clerk_id", clerkUserId)
          .single();
        userId = customer?.id || null;

        // Get user preferences for personalization
        if (userId) {
          userPreferences = await getUserPreferences(userId);
        }
      }
    } catch {
      // Continue without user context
    }

    // Use fuzzy search function with personalization
    const { data: products, error: productsError } = await (
      supabase as any
    ).rpc("fuzzy_search_products", {
      search_query: query || null,
      category_filter: category,
      format_filter: format,
      min_price: minPrice,
      max_price: maxPrice,
      user_preferred_categories: userPreferences?.categories || null,
      result_limit: limit,
      similarity_threshold: 0.1,
    });

    if (productsError) {
      // Fallback to direct database search if RPC functions don't exist
      // This uses ILIKE for simple pattern matching
      let fallbackQuery = (supabase as any)
        .from("products")
        .select(
          "id, slug, name, description, short_description, price, original_price, category, category_label, format, format_label, image_url, featured, bestseller"
        )
        .eq("is_active", true);

      // Apply text search with ILIKE
      if (query) {
        fallbackQuery = fallbackQuery.or(
          `name.ilike.%${query}%,description.ilike.%${query}%,short_description.ilike.%${query}%,category_label.ilike.%${query}%`
        );
      }

      // Apply filters
      if (category) {
        fallbackQuery = fallbackQuery.eq("category", category);
      }
      if (format) {
        fallbackQuery = fallbackQuery.eq("format", format);
      }
      if (minPrice !== null) {
        fallbackQuery = fallbackQuery.gte("price", minPrice);
      }
      if (maxPrice !== null) {
        fallbackQuery = fallbackQuery.lte("price", maxPrice);
      }

      // Order by relevance (featured first, then bestseller)
      fallbackQuery = fallbackQuery
        .order("featured", { ascending: false })
        .order("bestseller", { ascending: false })
        .order("created_at", { ascending: false })
        .limit(limit);

      const { data: fallbackProducts, error: fallbackError } =
        await fallbackQuery;

      if (fallbackError) {
        console.error("Fallback search error:", fallbackError);
      }

      const productList = fallbackProducts || [];

      // Track search query
      if (query) {
        trackSearchQuery({
          query,
          resultsCount: productList.length,
          userId: userId || undefined,
          filters: { category, format, minPrice, maxPrice },
          source,
        });

        // Update user history
        if (userId) {
          updateUserSearchHistory(userId, query);
        }
      }

      return NextResponse.json({
        products: productList,
        bundles: [],
        query,
        totalProducts: productList.length,
        totalBundles: 0,
      });
    }

    // Check if any results are fuzzy matches
    const hasFuzzyMatch =
      products?.some((p: FuzzySearchResult) => p.match_type === "fuzzy") ||
      false;
    const fuzzyProducts = products || [];

    // Search bundles if query provided and bundles included
    let bundles: unknown[] = [];
    if (query && includeBundle) {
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

    // Track search query (async, don't wait)
    if (query) {
      trackSearchQuery({
        query,
        resultsCount: fuzzyProducts.length + bundles.length,
        userId: userId || undefined,
        filters: { category, format, minPrice, maxPrice },
        source,
      });

      // Update user search history
      if (userId) {
        updateUserSearchHistory(userId, query);
      }
    }

    // Get facets if requested
    let facets = null;
    if (includeFacets) {
      facets = await getSearchFacets({
        query: query || undefined,
        category: category || undefined,
        format: format || undefined,
        minPrice: minPrice || undefined,
        maxPrice: maxPrice || undefined,
      });
    }

    return NextResponse.json({
      products: fuzzyProducts,
      bundles,
      query,
      totalProducts: fuzzyProducts.length,
      totalBundles: bundles.length,
      hasFuzzyMatch,
      facets,
    });
  } catch (error) {
    console.error("Search error:", error);
    return NextResponse.json(
      { error: "Search failed", products: [], bundles: [] },
      { status: 500 }
    );
  }
}
