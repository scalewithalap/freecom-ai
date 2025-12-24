/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/checkout/order-bumps - Get relevant order bumps based on cart
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const productIds = url.searchParams.get("productIds")?.split(",") || [];

    if (productIds.length === 0) {
      return NextResponse.json({ bumps: [] });
    }

    const supabase = createServerSupabaseClient();

    // Get order bumps triggered by products in cart
    const { data: bumps, error } = await (supabase as any)
      .from("order_bumps")
      .select(
        `
        id,
        bump_product_id,
        discount_percent,
        headline,
        description,
        products:bump_product_id (
          id,
          name,
          price,
          image_url
        )
      `
      )
      .in("trigger_product_id", productIds)
      .eq("is_active", true);

    if (error) throw error;

    // Transform to expected format
    const formattedBumps = (bumps || [])
      .filter((b: any) => b.products)
      .map((b: any) => ({
        id: b.id,
        product_id: b.products.id,
        product_name: b.products.name,
        product_image: b.products.image_url || "/placeholder-product.png",
        original_price: b.products.price,
        bump_price: b.products.price * (1 - (b.discount_percent || 0) / 100),
        discount_percent: b.discount_percent || 0,
        headline: b.headline,
        description: b.description,
      }));

    return NextResponse.json({ bumps: formattedBumps });
  } catch (error) {
    console.error("Error fetching order bumps:", error);
    return NextResponse.json({ bumps: [] });
  }
}
