import { NextRequest, NextResponse } from "next/server";
import { getPopularSearches, getUserRecentSearches } from "@/lib/search";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/search/suggestions - Get search suggestions
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";
    const limit = parseInt(searchParams.get("limit") || "8");

    // Get user's recent searches if authenticated
    let userRecentSearches: string[] = [];
    try {
      const { userId: clerkUserId } = await auth();
      if (clerkUserId) {
        const supabase = createServerSupabaseClient();

        const { data: customer } = await (supabase as any)
          .from("customers")
          .select("id")
          .eq("clerk_id", clerkUserId)
          .single();

        if (customer?.id) {
          userRecentSearches = await getUserRecentSearches(customer.id, 5);
        }
      }
    } catch {
      // Continue without user context
    }

    // Get popular searches
    const popularSearches = await getPopularSearches(30, limit);

    // If query is provided, filter suggestions that match
    let suggestions: Array<{ query: string; type: "recent" | "popular" }> = [];

    if (query) {
      const normalizedQuery = query.toLowerCase().trim();

      // Filter recent searches that start with query
      const matchingRecent = userRecentSearches
        .filter((s) => s.startsWith(normalizedQuery) && s !== normalizedQuery)
        .slice(0, 3)
        .map((q) => ({ query: q, type: "recent" as const }));

      // Filter popular searches that contain query
      const matchingPopular = popularSearches
        .filter(
          (s) =>
            s.query.includes(normalizedQuery) && s.query !== normalizedQuery
        )
        .slice(0, 5)
        .map((s) => ({ query: s.query, type: "popular" as const }));

      suggestions = [...matchingRecent, ...matchingPopular];
    } else {
      // No query - show recent then popular
      const recentSuggestions = userRecentSearches.slice(0, 3).map((q) => ({
        query: q,
        type: "recent" as const,
      }));

      const popularSuggestions = popularSearches.slice(0, 5).map((s) => ({
        query: s.query,
        type: "popular" as const,
      }));

      suggestions = [...recentSuggestions, ...popularSuggestions];
    }

    // Remove duplicates
    const seen = new Set<string>();
    suggestions = suggestions.filter((s) => {
      if (seen.has(s.query)) return false;
      seen.add(s.query);
      return true;
    });

    return NextResponse.json({
      suggestions: suggestions.slice(0, limit),
      recentSearches: userRecentSearches.slice(0, 5),
      popularSearches: popularSearches.slice(0, 5).map((s) => s.query),
    });
  } catch (error) {
    console.error("Error getting search suggestions:", error);
    return NextResponse.json(
      { error: "Failed to get suggestions", suggestions: [] },
      { status: 500 }
    );
  }
}
