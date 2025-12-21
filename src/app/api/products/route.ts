import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  cachedFetch,
  CacheStrategies,
  CacheKeys,
} from "@/lib/cache";

// Create a client for public reads
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Define product type for the response
interface DBProduct {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  is_active: boolean;
  featured: boolean;
  bestseller: boolean;
  created_at: string;
  [key: string]: unknown;
}

// Fetch products from database
async function fetchProductsFromDB(): Promise<DBProduct[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: products, error } = await (supabase as any)
    .from("products")
    .select("*")
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return products || [];
}

// Fetch featured/bestseller products from database
async function fetchFeaturedProductsFromDB(): Promise<DBProduct[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: products, error } = await (supabase as any)
    .from("products")
    .select("*")
    .eq("is_active", true)
    .or("featured.eq.true,bestseller.eq.true")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return products || [];
}

// GET /api/products - List all active products (with caching)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const featured = searchParams.get('featured') === 'true';
    const limit = parseInt(searchParams.get('limit') || '0', 10);

    let products: DBProduct[];
    
    if (featured) {
      // Fetch featured/bestseller products
      products = await cachedFetch(
        'products:featured',
        fetchFeaturedProductsFromDB,
        CacheStrategies.PRODUCTS
      );
    } else {
      // Use smart cache with 5-minute TTL and 10-minute stale-while-revalidate
      products = await cachedFetch(
        CacheKeys.products(),
        fetchProductsFromDB,
        CacheStrategies.PRODUCTS
      );
    }

    // Apply limit if specified
    if (limit > 0) {
      products = products.slice(0, limit);
    }

    return NextResponse.json({ products });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json(
      { error: "Failed to fetch products" },
      { status: 500 }
    );
  }
}

