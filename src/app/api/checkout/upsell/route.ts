/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/checkout/upsell - Get post-purchase upsell for an order
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const orderId = url.searchParams.get("orderId");

    if (!orderId) {
      return NextResponse.json({ upsell: null });
    }

    const supabase = createServerSupabaseClient();

    // Get the order and its products
    const { data: order } = await (supabase as any)
      .from("orders")
      .select("id, items")
      .eq("id", orderId)
      .single();

    if (!order) {
      return NextResponse.json({ upsell: null });
    }

    // Get product IDs from order
    const productIds =
      (order.items as any[])?.map((item: any) => item.product_id) || [];

    if (productIds.length === 0) {
      return NextResponse.json({ upsell: null });
    }

    // Find a matching post-purchase upsell
    const { data: upsells } = await (supabase as any)
      .from("post_purchase_upsells")
      .select(
        `
        id,
        discount_percent,
        headline,
        description,
        products:upsell_product_id (
          id,
          name,
          description,
          price,
          image_url
        )
      `
      )
      .in("trigger_product_id", productIds)
      .eq("is_active", true)
      .limit(1);

    if (!upsells || upsells.length === 0 || !upsells[0].products) {
      return NextResponse.json({ upsell: null });
    }

    const up = upsells[0];
    const product = up.products;

    return NextResponse.json({
      upsell: {
        id: product.id,
        name: product.name,
        description: up.description || product.description,
        image_url: product.image_url || "/placeholder-product.png",
        original_price: product.price,
        upsell_price: product.price * (1 - (up.discount_percent || 0) / 100),
        discount_percent: up.discount_percent || 0,
        headline: up.headline,
      },
    });
  } catch (error) {
    console.error("Error fetching upsell:", error);
    return NextResponse.json({ upsell: null });
  }
}

// POST /api/checkout/upsell - Process one-click upsell purchase
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { orderId, productId, price } = body;

    if (!orderId || !productId || !price) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get the original order
    const { data: order } = await (supabase as any)
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .single();

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Get product details
    const { data: product } = await (supabase as any)
      .from("products")
      .select("*")
      .eq("id", productId)
      .single();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    // Add to order items
    const updatedItems = [
      ...(order.items || []),
      {
        product_id: productId,
        product_name: product.name,
        price: price,
        quantity: 1,
        is_upsell: true,
      },
    ];

    // Update order total and items
    const { error: updateError } = await (supabase as any)
      .from("orders")
      .update({
        items: updatedItems,
        total: (order.total || 0) + price,
      })
      .eq("id", orderId);

    if (updateError) throw updateError;

    // Create purchase record
    await (supabase as any).from("purchases").insert({
      customer_id: order.customer_id,
      product_id: productId,
      order_id: orderId,
      price: price,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error processing upsell:", error);
    return NextResponse.json(
      { error: "Failed to process upsell" },
      { status: 500 }
    );
  }
}
