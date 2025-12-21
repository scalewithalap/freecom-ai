import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Create a client for public reads
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface SearchParams {
  q?: string;
  category?: string;
  format?: string;
  minPrice?: number;
  maxPrice?: number;
  limit?: number;
}

// GET /api/products/search - Search products with filters
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const params: SearchParams = {
      q: searchParams.get("q") || undefined,
      category: searchParams.get("category") || undefined,
      format: searchParams.get("format") || undefined,
      minPrice: searchParams.get("minPrice")
        ? parseFloat(searchParams.get("minPrice")!)
        : undefined,
      maxPrice: searchParams.get("maxPrice")
        ? parseFloat(searchParams.get("maxPrice")!)
        : undefined,
      limit: searchParams.get("limit")
        ? parseInt(searchParams.get("limit")!)
        : 50,
    };

    // Build the query
    let query = supabase.from("products").select("*").eq("is_active", true);

    // Category filter
    if (params.category && params.category !== "all") {
      query = query.eq("category", params.category);
    }

    // Format filter
    if (params.format && params.format !== "all") {
      query = query.eq("format", params.format);
    }

    // Price range filters
    if (params.minPrice !== undefined) {
      query = query.gte("price", params.minPrice);
    }
    if (params.maxPrice !== undefined) {
      query = query.lte("price", params.maxPrice);
    }

    // Text search - use ilike for basic search (full-text search requires the schema migration)
    if (params.q && params.q.trim()) {
      const searchTerm = `%${params.q.trim()}%`;
      query = query.or(
        `name.ilike.${searchTerm},description.ilike.${searchTerm},short_description.ilike.${searchTerm}`
      );
    }

    // Apply limit and order
    query = query
      .order("created_at", { ascending: false })
      .limit(params.limit || 50);

    const { data: products, error } = await query;

    if (error) {
      console.error("Search error:", error);
      return NextResponse.json(
        { error: "Failed to search products" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      products: products || [],
      count: products?.length || 0,
      query: params.q || "",
      filters: {
        category: params.category,
        format: params.format,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
      },
    });
  } catch (error) {
    console.error("Error in product search:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
