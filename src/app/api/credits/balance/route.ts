/**
 * GET /api/credits/balance
 * Returns current user's credit balance
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getCreditBalanceByClerkId, getUsageSummary } from "@/lib/credits";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get customer ID
    const supabase = createServerSupabaseClient();
    const { data: customer } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      // Return default balance for new users
      return NextResponse.json({
        balance: {
          customerId: null,
          subscriptionCredits: 0,
          subscriptionCreditsUsed: 0,
          subscriptionRemaining: 0,
          topupCredits: 0,
          totalAvailable: 0,
          currentTier: "free",
          cycleStart: null,
          cycleEnd: null,
          daysRemaining: null,
        },
        usage: {
          totalGenerations: 0,
          cycleGenerations: 0,
          byFeature: {},
        },
      });
    }

    // Get credit balance
    const balance = await getCreditBalanceByClerkId(userId);

    if (!balance) {
      return NextResponse.json({
        balance: {
          customerId: customer.id,
          subscriptionCredits: 0,
          subscriptionCreditsUsed: 0,
          subscriptionRemaining: 0,
          topupCredits: 0,
          totalAvailable: 0,
          currentTier: "free",
          cycleStart: null,
          cycleEnd: null,
          daysRemaining: null,
        },
        usage: {
          totalGenerations: 0,
          cycleGenerations: 0,
          byFeature: {},
        },
      });
    }

    // Get usage summary
    const usage = await getUsageSummary(customer.id);

    return NextResponse.json({
      balance,
      usage,
    });
  } catch (error) {
    console.error("Error fetching credit balance:", error);
    return NextResponse.json(
      { error: "Failed to fetch credit balance" },
      { status: 500 }
    );
  }
}
