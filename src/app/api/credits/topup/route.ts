/**
 * POST /api/credits/topup
 * Creates a Paddle checkout for purchasing a credit pack
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getCreditPackBySlug } from "@/lib/credits";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse request body
    const body = await request.json();
    const { packSlug } = body;

    if (!packSlug) {
      return NextResponse.json(
        { error: "Pack slug is required" },
        { status: 400 }
      );
    }

    // Get credit pack
    const pack = await getCreditPackBySlug(packSlug);

    if (!pack) {
      return NextResponse.json(
        { error: "Credit pack not found" },
        { status: 404 }
      );
    }

    if (!pack.paddlePriceId) {
      return NextResponse.json(
        { error: "Credit pack not configured for purchase" },
        { status: 400 }
      );
    }

    // Get customer info
    const supabase = createServerSupabaseClient();
    const { data: customer } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("customers")
      .select("id, email")
      .eq("clerk_id", userId)
      .single();

    // ============================================
    // SUBSCRIPTION TIER GATE
    // Only paid subscribers can purchase credit packs
    // ============================================
    if (!customer) {
      return NextResponse.json(
        { error: "Customer account not found. Please contact support." },
        { status: 404 }
      );
    }

    // Check subscription tier - only paid subscribers can buy credits
    const { data: subscription } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("subscriptions")
      .select("status, plan_id, subscription_plans(tier_slug, name)")
      .eq("customer_id", customer.id)
      .single();

    const tierSlug = (subscription?.subscription_plans as any)?.tier_slug;
    const isActiveSubscriber = subscription?.status === "active";
    const isFreeOrNoSubscription =
      !subscription || tierSlug === "free" || !isActiveSubscriber;

    if (isFreeOrNoSubscription) {
      return NextResponse.json(
        {
          error:
            "Credit packs are exclusively available to paid subscribers. Please upgrade your subscription to purchase AI credits.",
          upgradeRequired: true,
          upgradeUrl: "/pricing",
        },
        { status: 403 }
      );
    }

    // Generate unique order ID
    const orderId = `topup_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    // Return checkout data for Paddle.js
    // The frontend will use this to open the Paddle checkout
    return NextResponse.json({
      success: true,
      checkout: {
        priceId: pack.paddlePriceId,
        customData: {
          clerk_id: userId,
          customer_id: customer?.id || null,
          credit_pack_slug: pack.slug,
          credits: pack.credits,
          order_id: orderId,
        },
        settings: {
          displayMode: "overlay",
          theme: "light",
          locale: "en",
        },
      },
      pack: {
        id: pack.id,
        name: pack.name,
        credits: pack.credits,
        price: pack.price,
        currency: pack.currency,
      },
    });
  } catch (error) {
    console.error("Error creating topup checkout:", error);
    return NextResponse.json(
      { error: "Failed to create checkout" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/credits/topup
 * Returns available credit packs
 */
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    const { data: packs, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("credit_packs")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      throw error;
    }

    // Format packs with price per credit
    const formattedPacks = (packs || []).map((pack) => ({
      id: pack.id,
      name: pack.name,
      slug: pack.slug,
      description: pack.description,
      credits: pack.credits,
      price: pack.price,
      currency: pack.currency || "USD",
      pricePerCredit:
        pack.credits > 0 ? (pack.price / pack.credits).toFixed(3) : "0",
      badgeText: pack.badge_text,
      badgeColor: pack.badge_color || "#6366f1",
      isPopular: pack.is_popular,
      paddlePriceId: pack.paddle_price_id,
    }));

    return NextResponse.json({
      packs: formattedPacks,
    });
  } catch (error) {
    console.error("Error fetching credit packs:", error);
    return NextResponse.json(
      { error: "Failed to fetch credit packs" },
      { status: 500 }
    );
  }
}
