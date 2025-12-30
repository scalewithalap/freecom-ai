import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/gifts/redeem - Redeem a gift code
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { giftCode } = body;

    if (!giftCode || typeof giftCode !== "string") {
      return NextResponse.json(
        { error: "Gift code is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer
    const { data: customer, error: customerError } = await (supabase as any)
      .from("customers")
      .select("id, email")
      .eq("clerk_id", userId)
      .single();

    if (customerError || !customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Find the gift
    const { data: gift, error: giftError } = await (supabase as any)
      .from("gift_purchases")
      .select("*, products:product_id(name, image_url, slug)")
      .eq("gift_code", giftCode.toUpperCase().trim())
      .single();

    if (giftError || !gift) {
      return NextResponse.json({ error: "Invalid gift code" }, { status: 404 });
    }

    // Check if already redeemed
    if (gift.is_redeemed) {
      return NextResponse.json(
        { error: "This gift has already been redeemed" },
        { status: 400 }
      );
    }

    // Check if expired
    if (gift.expires_at && new Date(gift.expires_at) < new Date()) {
      await (supabase as any)
        .from("gift_purchases")
        .update({ status: "expired", updated_at: new Date().toISOString() })
        .eq("id", gift.id);
      return NextResponse.json(
        { error: "This gift has expired" },
        { status: 400 }
      );
    }

    // Check if cancelled
    if (gift.status === "cancelled") {
      return NextResponse.json(
        { error: "This gift has been cancelled" },
        { status: 400 }
      );
    }

    // Check if user already owns this product
    const { data: existingPurchase } = await (supabase as any)
      .from("purchases")
      .select("id")
      .eq("customer_id", customer.id)
      .eq("product_id", gift.product_id)
      .single();

    if (existingPurchase) {
      return NextResponse.json(
        {
          error: "You already own this product",
          productName: gift.products?.name,
        },
        { status: 400 }
      );
    }

    // Redeem the gift - create purchase for recipient
    const { error: purchaseError } = await (supabase as any)
      .from("purchases")
      .insert({
        customer_id: customer.id,
        product_id: gift.product_id,
        order_id: gift.order_id,
      });

    if (purchaseError) {
      console.error("Error creating purchase:", purchaseError);
      return NextResponse.json(
        { error: "Failed to redeem gift" },
        { status: 500 }
      );
    }

    // Mark gift as redeemed
    await (supabase as any)
      .from("gift_purchases")
      .update({
        is_redeemed: true,
        redeemed_at: new Date().toISOString(),
        redeemed_by_customer_id: customer.id,
        status: "redeemed",
        updated_at: new Date().toISOString(),
      })
      .eq("id", gift.id);

    return NextResponse.json({
      success: true,
      message: "Gift redeemed successfully!",
      product: {
        id: gift.product_id,
        name: gift.products?.name || "Product",
        slug: gift.products?.slug,
        image: gift.products?.image_url,
      },
      fromName: gift.gifter_name,
      giftMessage: gift.gift_message,
    });
  } catch (error) {
    console.error("Error redeeming gift:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// GET /api/gifts/redeem?code=XXX - Check gift code validity (before login)
export async function GET(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const giftCode = url.searchParams.get("code");

    if (!giftCode) {
      return NextResponse.json(
        { error: "Gift code is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: gift, error } = await (supabase as any)
      .from("gift_purchases")
      .select(
        "id, is_redeemed, status, expires_at, gifter_name, gift_message, products:product_id(name, image_url)"
      )
      .eq("gift_code", giftCode.toUpperCase().trim())
      .single();

    if (error || !gift) {
      return NextResponse.json(
        { valid: false, error: "Invalid gift code" },
        { status: 404 }
      );
    }

    if (gift.is_redeemed) {
      return NextResponse.json({
        valid: false,
        error: "This gift has already been redeemed",
      });
    }

    if (gift.expires_at && new Date(gift.expires_at) < new Date()) {
      return NextResponse.json({
        valid: false,
        error: "This gift has expired",
      });
    }

    if (gift.status === "cancelled") {
      return NextResponse.json({
        valid: false,
        error: "This gift has been cancelled",
      });
    }

    return NextResponse.json({
      valid: true,
      gift: {
        fromName: gift.gifter_name,
        message: gift.gift_message,
        productName: gift.products?.name,
        productImage: gift.products?.image_url,
      },
    });
  } catch (error) {
    console.error("Error checking gift code:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
