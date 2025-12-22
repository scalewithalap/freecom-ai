/**
 * POST /api/subscription/cancel
 * Cancels the user's subscription (at end of billing period)
 */

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const PADDLE_API_KEY = process.env.PADDLE_API_KEY;
const PADDLE_API_URL =
  process.env.NEXT_PUBLIC_PADDLE_ENVIRONMENT === "production"
    ? "https://api.paddle.com"
    : "https://sandbox-api.paddle.com";

export async function POST() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get customer and subscription
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: subscription } = await (supabase as any)
      .from("subscriptions")
      .select("*")
      .eq("customer_id", customer.id)
      .single();

    if (!subscription) {
      return NextResponse.json(
        { error: "No active subscription" },
        { status: 404 }
      );
    }

    if (!subscription.paddle_subscription_id) {
      return NextResponse.json(
        { error: "Invalid subscription" },
        { status: 400 }
      );
    }

    // Cancel via Paddle API (effective at end of billing period)
    const paddleResponse = await fetch(
      `${PADDLE_API_URL}/subscriptions/${subscription.paddle_subscription_id}/cancel`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PADDLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          effective_from: "next_billing_period",
        }),
      }
    );

    if (!paddleResponse.ok) {
      const errorData = await paddleResponse.json();
      console.error("Paddle cancel error:", errorData);
      return NextResponse.json(
        { error: "Failed to cancel subscription with Paddle" },
        { status: 500 }
      );
    }

    // Update local record
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from("subscriptions")
      .update({
        cancel_at_period_end: true,
        cancelled_at: new Date().toISOString(),
      })
      .eq("id", subscription.id);

    // Log event
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("subscription_events").insert({
      subscription_id: subscription.id,
      customer_id: customer.id,
      event_type: "cancelled_by_user",
      old_status: subscription.status,
      new_status: subscription.status,
      metadata: { effective_from: "next_billing_period" },
    });

    return NextResponse.json({
      success: true,
      message: "Subscription will cancel at end of billing period",
      cancelAt: subscription.current_period_end,
    });
  } catch (error) {
    console.error("Error cancelling subscription:", error);
    return NextResponse.json(
      { error: "Failed to cancel subscription" },
      { status: 500 }
    );
  }
}
