/**
 * GET /api/subscription
 * Returns current user's subscription status
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  dbRowToSubscription,
  dbRowToSubscriptionPlan,
} from "@/lib/subscription/types";

export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({
        isSubscriber: false,
        subscription: null,
        discountPercent: 0,
        canAccessExclusive: false,
      });
    }

    const supabase = createServerSupabaseClient();

    // Get customer by clerk_id
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({
        isSubscriber: false,
        subscription: null,
        discountPercent: 0,
        canAccessExclusive: false,
      });
    }

    // Get subscription with plan details
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: subscriptionRow } = await (supabase as any)
      .from("subscriptions")
      .select(
        `
        *,
        subscription_plans (*)
      `
      )
      .eq("customer_id", customer.id)
      .single();

    if (!subscriptionRow) {
      return NextResponse.json({
        isSubscriber: false,
        subscription: null,
        discountPercent: 0,
        canAccessExclusive: false,
      });
    }

    const subscription = dbRowToSubscription(subscriptionRow);
    const plan = subscriptionRow.subscription_plans
      ? dbRowToSubscriptionPlan(subscriptionRow.subscription_plans)
      : null;

    const isActiveSubscriber = ["active", "trialing", "past_due"].includes(
      subscription.status
    );
    const isInGracePeriod =
      subscription.status === "past_due" &&
      subscription.gracePeriodEndsAt !== null;

    return NextResponse.json({
      isSubscriber: isActiveSubscriber,
      subscription: {
        ...subscription,
        plan,
      },
      discountPercent: isActiveSubscriber && plan ? plan.discountPercent : 0,
      canAccessExclusive: isActiveSubscriber,
      isInGracePeriod,
      gracePeriodEndsAt: subscription.gracePeriodEndsAt,
    });
  } catch (error) {
    console.error("Error fetching subscription:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscription" },
      { status: 500 }
    );
  }
}
