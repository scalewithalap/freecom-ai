/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { v4 as uuidv4 } from "uuid";

const REFEREE_DISCOUNT_PERCENT = 10;
const REFERRER_REWARD_AMOUNT = 5.0;

// Generate a unique referral code
function generateReferralCode(firstName: string): string {
  const base = firstName.toUpperCase().slice(0, 4) || "REF";
  const suffix = uuidv4().slice(0, 6).toUpperCase();
  return `${base}${suffix}`;
}

// GET /api/referrals - Get user's referrals
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get user's referral code
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id, referral_code")
      .eq("clerk_id", userId)
      .single();

    // Get user's referrals
    const { data: referrals } = await (supabase as any)
      .from("referrals")
      .select("*")
      .eq("referrer_id", userId)
      .order("created_at", { ascending: false });

    // Calculate stats
    const stats = {
      totalReferrals: referrals?.length || 0,
      pendingReferrals:
        referrals?.filter((r: { status: string }) => r.status === "pending")
          .length || 0,
      convertedReferrals:
        referrals?.filter(
          (r: { status: string }) =>
            r.status === "purchased" || r.status === "rewarded"
        ).length || 0,
      totalEarnings:
        referrals
          ?.filter((r: { status: string }) => r.status === "rewarded")
          .reduce(
            (sum: number, r: { referrer_reward_amount: number }) =>
              sum + (r.referrer_reward_amount || 0),
            0
          ) || 0,
    };

    // Generate referral link
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || "https://zeroheadache.com";
    const referralCode = customer?.referral_code || "";
    const referralLink = referralCode ? `${baseUrl}?ref=${referralCode}` : null;

    return NextResponse.json({
      referralCode: customer?.referral_code || null,
      referralLink,
      referrals: referrals || [],
      stats,
      rewardAmount: REFERRER_REWARD_AMOUNT,
      discountPercent: REFEREE_DISCOUNT_PERCENT,
    });
  } catch (error) {
    console.error("Error fetching referrals:", error);
    return NextResponse.json(
      { error: "Failed to fetch referrals" },
      { status: 500 }
    );
  }
}

// POST /api/referrals - Create a referral code (one per user)
export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await currentUser();
    const firstName = user?.firstName || "User";

    const supabase = createServerSupabaseClient();

    // Check if user already has a referral code
    const { data: existingCustomer } = await (supabase as any)
      .from("customers")
      .select("id, referral_code")
      .eq("clerk_id", userId)
      .single();

    if (existingCustomer?.referral_code) {
      return NextResponse.json({
        referralCode: existingCustomer.referral_code,
        message: "You already have a referral code",
      });
    }

    // Generate unique referral code
    let referralCode = generateReferralCode(firstName);
    let attempts = 0;

    // Keep generating until we find a unique code
    while (attempts < 5) {
      const { data: existing } = await (supabase as any)
        .from("customers")
        .select("id")
        .eq("referral_code", referralCode)
        .single();

      if (!existing) break;

      referralCode = generateReferralCode(firstName);
      attempts++;
    }

    // Update customer with referral code
    if (existingCustomer) {
      await (supabase as any)
        .from("customers")
        .update({ referral_code: referralCode })
        .eq("id", existingCustomer.id);
    } else {
      // Create customer record if doesn't exist
      const email =
        user?.emailAddresses[0]?.emailAddress || `${userId}@placeholder.com`;
      await (supabase as any).from("customers").insert({
        clerk_id: userId,
        email,
        referral_code: referralCode,
      });
    }

    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL || "https://zeroheadache.com";
    const referralLink = `${baseUrl}?ref=${referralCode}`;

    return NextResponse.json({
      referralCode,
      referralLink,
      message: "Referral code created successfully",
    });
  } catch (error) {
    console.error("Error creating referral code:", error);
    return NextResponse.json(
      { error: "Failed to create referral code" },
      { status: 500 }
    );
  }
}
