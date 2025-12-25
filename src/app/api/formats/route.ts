import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * GET /api/formats - List all active product formats (public)
 * Returns formats from Supabase with product counts
 */
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Fetch active formats from product_formats table
    const { data: formats, error: formatError } = await (supabase as any)
      .from("product_formats")
      .select("id, name, slug, description")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (formatError) {
      console.error("Error fetching formats:", formatError);
      return NextResponse.json({ formats: [] });
    }

    // Fetch products to count per format
    const { data: products, error: prodError } = await (supabase as any)
      .from("products")
      .select("format")
      .eq("is_active", true);

    if (prodError) {
      console.error("Error fetching products for counts:", prodError);
    }

    // Calculate counts per format
    const counts: Record<string, number> = {};
    let totalProducts = 0;
    (products || []).forEach((p: { format: string }) => {
      counts[p.format] = (counts[p.format] || 0) + 1;
      totalProducts++;
    });

    // Format response with counts
    const formatsWithCounts = [
      {
        id: "all",
        slug: "all",
        name: "All Formats",
        label: "All Formats",
        count: totalProducts,
      },
      ...(formats || []).map(
        (fmt: { id: string; name: string; slug: string }) => ({
          id: fmt.slug, // Use slug as ID for filtering
          slug: fmt.slug,
          name: fmt.name,
          label: fmt.name,
          count: counts[fmt.slug] || 0,
        })
      ),
    ];

    return NextResponse.json({
      formats: formatsWithCounts,
      success: true,
    });
  } catch (error) {
    console.error("Error fetching formats:", error);
    return NextResponse.json({ formats: [], success: false });
  }
}
