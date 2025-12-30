import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";

// GET /api/affiliate - Get current user's affiliate status
export async function GET() {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServerSupabaseClient();

  const { data: affiliate, error } = await (supabase as any)
    .from("affiliates")
    .select(
      `
      *,
      affiliate_coupons (
        id,
        discount_code_id,
        custom_commission_rate
      )
    `
    )
    .eq("clerk_id", userId)
    .single();

  if (error && error.code !== "PGRST116") {
    console.error("Error fetching affiliate:", error);
    return NextResponse.json(
      { error: "Failed to fetch affiliate data" },
      { status: 500 }
    );
  }

  if (!affiliate) {
    return NextResponse.json({ isAffiliate: false });
  }

  return NextResponse.json({
    isAffiliate: true,
    affiliate,
  });
}

// POST /api/affiliate - Apply to become an affiliate
export async function POST(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { name, email, website_url, social_links, application_note } = body;

    if (!name || !email) {
      return NextResponse.json(
        { error: "Name and email are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if user already has an affiliate account

    const { data: existing } = await (supabase as any)
      .from("affiliates")
      .select("id, status")
      .eq("clerk_id", userId)
      .single();

    if (existing) {
      return NextResponse.json(
        {
          error: "You already have an affiliate account",
          status: existing.status,
        },
        { status: 400 }
      );
    }

    // Generate unique referral code
    let referralCode: string;
    let isUnique = false;

    while (!isUnique) {
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      referralCode = Array.from(
        { length: 8 },
        () => chars[Math.floor(Math.random() * chars.length)]
      ).join("");

      const { data: existingCode } = await (supabase as any)
        .from("affiliates")
        .select("id")
        .eq("referral_code", referralCode)
        .single();

      if (!existingCode) {
        isUnique = true;
      }
    }

    // Fetch global commission rate from site settings
    let globalCommissionRate = 10; // default
    const { data: commissionSetting } = await (supabase as any)
      .from("site_settings")
      .select("value")
      .eq("key", "affiliate_commission_rate")
      .single();

    if (commissionSetting?.value?.value) {
      globalCommissionRate = Number(commissionSetting.value.value) || 10;
    }

    // Create affiliate application

    const { data: affiliate, error } = await (supabase as any)
      .from("affiliates")
      .insert({
        clerk_id: userId,
        email,
        name,
        referral_code: referralCode!,
        payout_email: email,
        website_url: website_url || null,
        social_links: social_links || {},
        application_note: application_note || null,
        status: "pending",
        commission_rate: globalCommissionRate,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating affiliate:", error);
      return NextResponse.json(
        { error: "Failed to submit application" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Application submitted successfully. We'll review it shortly!",
        affiliate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// PATCH /api/affiliate - Update affiliate settings
export async function PATCH(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { payout_email, payout_method, website_url, social_links } = body;

    const supabase = createServerSupabaseClient();

    // Build update object

    const updateData: any = {};
    if (payout_email !== undefined) updateData.payout_email = payout_email;
    if (payout_method !== undefined) updateData.payout_method = payout_method;
    if (website_url !== undefined) updateData.website_url = website_url;
    if (social_links !== undefined) updateData.social_links = social_links;

    const { data: affiliate, error } = await (supabase as any)
      .from("affiliates")
      .update(updateData)
      .eq("clerk_id", userId)
      .select()
      .single();

    if (error) {
      console.error("Error updating affiliate:", error);
      return NextResponse.json(
        { error: "Failed to update settings" },
        { status: 500 }
      );
    }

    return NextResponse.json({ affiliate });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
