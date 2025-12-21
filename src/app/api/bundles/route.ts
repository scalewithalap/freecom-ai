import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/bundles - Public API to fetch active bundles with products
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: bundles, error } = await (supabase as any)
      .from("bundles")
      .select(
        `
        *,
        bundle_products(
          product_id,
          display_order,
          products(id, name, slug, price, original_price, image_url, format_label, short_description)
        )
      `
      )
      .eq("is_active", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Transform to include products array and calculated values
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const transformedBundles = bundles?.map((bundle: any) => {
      const products =
        bundle.bundle_products
          ?.sort(
            (a: { display_order: number }, b: { display_order: number }) =>
              a.display_order - b.display_order
          )
          .map((bp: { products: unknown }) => bp.products)
          .filter(Boolean) || [];

      const totalValue = products.reduce(
        (sum: number, p: { original_price?: number; price: number }) =>
          sum + (p?.original_price || p?.price || 0),
        0
      );

      const savings = totalValue - bundle.price;
      const savingsPercent =
        totalValue > 0 ? Math.round((savings / totalValue) * 100) : 0;

      return {
        id: bundle.id,
        slug: bundle.slug,
        name: bundle.name,
        description: bundle.description,
        short_description: bundle.short_description,
        price: bundle.price,
        image_url: bundle.image_url,
        paddle_price_id: bundle.paddle_price_id,
        featured: bundle.featured,
        bonus_content: bundle.bonus_content,
        faq: bundle.faq || [],
        products,
        product_count: products.length,
        total_value: totalValue,
        savings,
        savings_percent: savingsPercent,
      };
    });

    return NextResponse.json({ bundles: transformedBundles });
  } catch (error) {
    console.error("Error fetching bundles:", error);
    return NextResponse.json(
      { error: "Failed to fetch bundles" },
      { status: 500 }
    );
  }
}
