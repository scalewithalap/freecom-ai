import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * GET /api/categories - List all active product categories (public)
 * Returns categories from Supabase with product counts
 */
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Fetch active categories
    const { data: categories, error: catError } = await (supabase as any)
      .from("categories")
      .select("id, name, slug, description")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (catError) {
      console.error("Error fetching categories:", catError);
      return NextResponse.json({ categories: [] });
    }

    // Fetch products to count per category
    const { data: products, error: prodError } = await (supabase as any)
      .from("products")
      .select("category")
      .eq("is_active", true);

    if (prodError) {
      console.error("Error fetching products for counts:", prodError);
    }

    // Calculate counts per category
    const counts: Record<string, number> = {};
    let totalProducts = 0;
    (products || []).forEach((p: { category: string }) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
      totalProducts++;
    });

    // Format response with counts
    const categoriesWithCounts = [
      { id: "all", slug: "all", name: "All Products", count: totalProducts },
      ...(categories || []).map(
        (cat: { id: string; name: string; slug: string }) => ({
          id: cat.slug, // Use slug as ID for filtering
          slug: cat.slug,
          name: cat.name,
          label: cat.name,
          count: counts[cat.slug] || 0,
        })
      ),
    ];

    return NextResponse.json({
      categories: categoriesWithCounts,
      success: true,
    });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json({ categories: [], success: false });
  }
}
