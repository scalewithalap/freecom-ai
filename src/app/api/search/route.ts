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

      // Fetch bundles for fallback path with comprehensive filtering
      let fallbackBundles: unknown[] = [];
      if (includeBundle) {
        // Fetch bundles with their products for filtering
        let bundleQuery = (supabase as any)
          .from("bundles")
          .select(
            `
            id, slug, name, short_description, price, image_url, featured,
            bundle_products(
              products(id, format, category, average_rating)
            )
          `
          )
          .eq("is_active", true);

        if (query) {
          bundleQuery = bundleQuery.or(
            `name.ilike.%${query}%,description.ilike.%${query}%`
          );
        }

        // Apply price filter directly on bundle price
        if (minPrice) {
          bundleQuery = bundleQuery.gte("price", minPrice);
        }
        if (maxPrice) {
          bundleQuery = bundleQuery.lte("price", maxPrice);
        }

        const { data: bundleData, error: bundleErr } = await bundleQuery
          .order("featured", { ascending: false })
          .limit(20);

        if (!bundleErr && bundleData) {
          // Filter bundles based on product attributes (format, category, rating)
          const minRating = searchParams.get("minRating")
            ? parseFloat(searchParams.get("minRating")!)
            : null;

          fallbackBundles = bundleData
            .filter((bundle: any) => {
              const bundleProducts =
                bundle.bundle_products
                  ?.map((bp: any) => bp.products)
                  .filter(Boolean) || [];

              // If no products, show bundle only when no format/category/rating filters
              if (bundleProducts.length === 0) {
                return !format && !category && !minRating;
              }

              // Check if bundle has at least one product matching format filter
              if (format) {
                const hasMatchingFormat = bundleProducts.some(
                  (p: any) => p.format === format
                );
                if (!hasMatchingFormat) return false;
              }

              // Check if bundle has at least one product matching category filter
              if (category) {
                const hasMatchingCategory = bundleProducts.some(
                  (p: any) => p.category === category
                );
                if (!hasMatchingCategory) return false;
              }

              // Check if bundle's average rating meets minimum rating filter
              if (minRating) {
                const avgRatings = bundleProducts
                  .filter((p: any) => p.average_rating != null)
                  .map((p: any) => p.average_rating);
                if (avgRatings.length === 0) return false;
                const bundleAvgRating =
                  avgRatings.reduce((sum: number, r: number) => sum + r, 0) /
                  avgRatings.length;
                if (bundleAvgRating < minRating) return false;
              }

              return true;
            })
            .map((bundle: any) => ({
              id: bundle.id,
              slug: bundle.slug,
              name: bundle.name,
              short_description: bundle.short_description,
              price: bundle.price,
              image_url: bundle.image_url,
              featured: bundle.featured,
            }));
        }
      }

      // Get facets even in fallback mode
      let fallbackFacets = null;
      if (includeFacets) {
        fallbackFacets = await getSearchFacets({
          query: query || undefined,
          category: category || undefined,
          format: format || undefined,
          minPrice: minPrice || undefined,
          maxPrice: maxPrice || undefined,
        });
      }

      // Track search query
      if (query) {
        trackSearchQuery({
          query,
          resultsCount: productList.length + fallbackBundles.length,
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
        bundles: fallbackBundles,
        query,
        totalProducts: productList.length,
        totalBundles: fallbackBundles.length,
        facets: fallbackFacets,
      });
    }

    // Check if any results are fuzzy matches
    const hasFuzzyMatch =
      products?.some((p: FuzzySearchResult) => p.match_type === "fuzzy") ||
      false;
    const fuzzyProducts = products || [];

    // Search bundles with comprehensive filtering
    let bundles: unknown[] = [];
    if (includeBundle) {
      // Fetch bundles with their products for filtering
      let bundleQuery = (supabase as any)
        .from("bundles")
        .select(
          `
          id, slug, name, short_description, price, image_url, featured,
          bundle_products(
            products(id, format, category, average_rating)
          )
        `
        )
        .eq("is_active", true);

      // Apply search filter if query exists
      if (query) {
        bundleQuery = bundleQuery.or(
          `name.ilike.%${query}%,description.ilike.%${query}%`
        );
      }

      // Apply price filter directly on bundle price
      if (minPrice) {
        bundleQuery = bundleQuery.gte("price", minPrice);
      }
      if (maxPrice) {
        bundleQuery = bundleQuery.lte("price", maxPrice);
      }

      const { data: bundleData, error: bundlesError } = await bundleQuery
        .order("featured", { ascending: false })
        .limit(20);

      if (bundlesError) {
        console.error("Bundles search error:", bundlesError);
      } else if (bundleData) {
        // Filter bundles based on product attributes (format, category, rating)
        const minRating = searchParams.get("minRating")
          ? parseFloat(searchParams.get("minRating")!)
          : null;

        bundles = bundleData
          .filter((bundle: any) => {
            const bundleProducts =
              bundle.bundle_products
                ?.map((bp: any) => bp.products)
                .filter(Boolean) || [];

            // If no products, show bundle only when no format/category/rating filters
            if (bundleProducts.length === 0) {
              return !format && !category && !minRating;
            }

            // Check if bundle has at least one product matching format filter
            if (format) {
              const hasMatchingFormat = bundleProducts.some(
                (p: any) => p.format === format
              );
              if (!hasMatchingFormat) return false;
            }

            // Check if bundle has at least one product matching category filter
            if (category) {
              const hasMatchingCategory = bundleProducts.some(
                (p: any) => p.category === category
              );
              if (!hasMatchingCategory) return false;
            }

            // Check if bundle's average rating meets minimum rating filter
            if (minRating) {
              const avgRatings = bundleProducts
                .filter((p: any) => p.average_rating != null)
                .map((p: any) => p.average_rating);
              if (avgRatings.length === 0) return false;
              const bundleAvgRating =
                avgRatings.reduce((sum: number, r: number) => sum + r, 0) /
                avgRatings.length;
              if (bundleAvgRating < minRating) return false;
            }

            return true;
          })
          .map((bundle: any) => ({
            id: bundle.id,
            slug: bundle.slug,
            name: bundle.name,
            short_description: bundle.short_description,
            price: bundle.price,
            image_url: bundle.image_url,
            featured: bundle.featured,
          }));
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
