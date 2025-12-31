import { createServerSupabaseClient } from "@/lib/supabase/server";

// Track a search query for analytics
export async function trackSearchQuery(params: {
  query: string;
  resultsCount: number;
  userId?: string;
  sessionId?: string;
  filters?: Record<string, unknown>;
  source?: string;
}): Promise<string | null> {
  try {
    const supabase = createServerSupabaseClient();
    const normalizedQuery = params.query.toLowerCase().trim();

    const { data, error } = await (supabase as any)
      .from("search_queries")
      .insert({
        query: params.query,
        query_normalized: normalizedQuery,
        user_id: params.userId || null,
        session_id: params.sessionId || null,
        results_count: params.resultsCount,
        is_zero_result: params.resultsCount === 0,
        filters: params.filters || {},
        source: params.source || "search_page",
      })
      .select("id")
      .single();

    if (error) {
      console.error("Error tracking search query:", error);
      return null;
    }

    return data?.id || null;
  } catch (error) {
    console.error("Error tracking search query:", error);
    return null;
  }
}

// Track a click on a search result
export async function trackSearchClick(params: {
  searchQueryId?: string;
  query: string;
  productId?: string;
  bundleId?: string;
  position: number;
  userId?: string;
}): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();

    await (supabase as any).from("search_clicks").insert({
      search_query_id: params.searchQueryId || null,
      query: params.query,
      product_id: params.productId || null,
      bundle_id: params.bundleId || null,
      result_position: params.position,
      user_id: params.userId || null,
    });
  } catch (error) {
    console.error("Error tracking search click:", error);
  }
}

// Get popular search terms
export async function getPopularSearches(
  days: number = 30,
  limit: number = 10
): Promise<Array<{ query: string; count: number }>> {
  try {
    const supabase = createServerSupabaseClient();

    const { data, error } = await (supabase as any).rpc(
      "get_popular_searches",
      {
        time_range_days: days,
        result_limit: limit,
      }
    );

    if (error) {
      console.error("Error getting popular searches:", error);
      return [];
    }

    return (data || []).map(
      (item: { query: string; search_count: number }) => ({
        query: item.query,
        count: item.search_count,
      })
    );
  } catch (error) {
    console.error("Error getting popular searches:", error);
    return [];
  }
}

// Get zero-result searches for admin
export async function getZeroResultSearches(
  days: number = 30,
  limit: number = 20
): Promise<Array<{ query: string; count: number; lastSearched: string }>> {
  try {
    const supabase = createServerSupabaseClient();

    const { data, error } = await (supabase as any).rpc(
      "get_zero_result_searches",
      {
        time_range_days: days,
        result_limit: limit,
      }
    );

    if (error) {
      console.error("Error getting zero-result searches:", error);
      return [];
    }

    return (data || []).map(
      (item: {
        query: string;
        search_count: number;
        last_searched_at: string;
      }) => ({
        query: item.query,
        count: item.search_count,
        lastSearched: item.last_searched_at,
      })
    );
  } catch (error) {
    console.error("Error getting zero-result searches:", error);
    return [];
  }
}

// Update user search history for personalization
export async function updateUserSearchHistory(
  userId: string,
  query: string
): Promise<void> {
  try {
    const supabase = createServerSupabaseClient();

    // Get existing history

    const { data: existing } = await (supabase as any)
      .from("user_search_history")
      .select("id, recent_queries")
      .eq("user_id", userId)
      .single();

    const normalizedQuery = query.toLowerCase().trim();

    if (existing) {
      // Update existing - prepend new query, keep last 20
      const recentQueries = [
        normalizedQuery,
        ...(existing.recent_queries || []).filter(
          (q: string) => q !== normalizedQuery
        ),
      ].slice(0, 20);

      await (supabase as any)
        .from("user_search_history")
        .update({
          recent_queries: recentQueries,
          updated_at: new Date().toISOString(),
        })
        .eq("id", existing.id);
    } else {
      // Create new entry

      await (supabase as any).from("user_search_history").insert({
        user_id: userId,
        recent_queries: [normalizedQuery],
      });
    }
  } catch (error) {
    console.error("Error updating user search history:", error);
  }
}

// Get user's preferred categories for personalization
export async function getUserPreferences(
  userId: string
): Promise<{ categories: string[]; formats: string[] } | null> {
  try {
    const supabase = createServerSupabaseClient();

    const { data } = await (supabase as any)
      .from("user_search_history")
      .select("viewed_categories, preferred_categories")
      .eq("user_id", userId)
      .single();

    if (!data) return null;

    // Get top categories from preferences or viewed
    const categories = data.viewed_categories?.slice(0, 3) || [];
    const formats: string[] = [];

    return { categories, formats };
  } catch {
    return null;
  }
}

// Get user's recent searches
export async function getUserRecentSearches(
  userId: string,
  limit: number = 5
): Promise<string[]> {
  try {
    const supabase = createServerSupabaseClient();

    const { data } = await (supabase as any)
      .from("user_search_history")
      .select("recent_queries")
      .eq("user_id", userId)
      .single();

    return (data?.recent_queries || []).slice(0, limit);
  } catch {
    return [];
  }
}

// Search facets interface
export interface SearchFacets {
  categories: Array<{ value: string; label: string; count: number }>;
  formats: Array<{ value: string; label: string; count: number }>;
  price: { min: number; max: number; median: number };
}

// Get search facets for dynamic filtering
export async function getSearchFacets(params: {
  query?: string;
  category?: string;
  format?: string;
  minPrice?: number;
  maxPrice?: number;
}): Promise<SearchFacets | null> {
  try {
    const supabase = createServerSupabaseClient();

    // First try RPC function
    const { data, error } = await (supabase as any).rpc("get_search_facets", {
      search_query: params.query || null,
      category_filter: params.category || null,
      format_filter: params.format || null,
      min_price: params.minPrice || null,
      max_price: params.maxPrice || null,
    });

    if (!error && data) {
      return data as SearchFacets;
    }

    // Fallback: Query database directly for facets
    console.log("[getSearchFacets] RPC failed, using fallback query");

    // Get all active products
    const { data: products, error: productsError } = await (supabase as any)
      .from("products")
      .select("category, category_label, format, format_label, price")
      .eq("is_active", true);

    if (productsError || !products) {
      console.error("Error fetching products for facets:", productsError);
      return null;
    }

    // Build category facets
    const categoryMap = new Map<string, { label: string; count: number }>();
    const formatMap = new Map<string, { label: string; count: number }>();
    const prices: number[] = [];

    for (const product of products) {
      // Categories
      if (product.category) {
        const existing = categoryMap.get(product.category);
        if (existing) {
          existing.count++;
        } else {
          categoryMap.set(product.category, {
            label: product.category_label || product.category,
            count: 1,
          });
        }
      }

      // Formats
      if (product.format) {
        const existing = formatMap.get(product.format);
        if (existing) {
          existing.count++;
        } else {
          formatMap.set(product.format, {
            label: product.format_label || product.format,
            count: 1,
          });
        }
      }

      // Prices
      if (product.price) {
        prices.push(product.price);
      }
    }

    // Convert maps to arrays
    const categories = Array.from(categoryMap.entries()).map(
      ([value, { label, count }]) => ({ value, label, count })
    );

    const formats = Array.from(formatMap.entries()).map(
      ([value, { label, count }]) => ({ value, label, count })
    );

    // Calculate price stats
    prices.sort((a, b) => a - b);
    const priceStats = {
      min: prices.length > 0 ? prices[0] : 0,
      max: prices.length > 0 ? prices[prices.length - 1] : 100,
      median: prices.length > 0 ? prices[Math.floor(prices.length / 2)] : 50,
    };

    return {
      categories,
      formats,
      price: priceStats,
    };
  } catch (error) {
    console.error("Error getting search facets:", error);
    return null;
  }
}
