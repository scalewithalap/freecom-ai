/**
 * POST /api/subscription/pause
 * Pauses the user's subscription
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

    if (subscription.status !== "active") {
      return NextResponse.json(
        { error: "Subscription is not active" },
        { status: 400 }
      );
    }

    if (!subscription.paddle_subscription_id) {
      return NextResponse.json(
        { error: "Invalid subscription" },
        { status: 400 }
      );
    }

    // Pause via Paddle API
    const paddleResponse = await fetch(
      `${PADDLE_API_URL}/subscriptions/${subscription.paddle_subscription_id}/pause`,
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
      console.error("Paddle pause error:", errorData);
      return NextResponse.json(
        { error: "Failed to pause subscription with Paddle" },
        { status: 500 }
      );
    }

    // Update local record
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any)
      .from("subscriptions")
      .update({
        paused_at: new Date().toISOString(),
      })
      .eq("id", subscription.id);

    // Log event
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase as any).from("subscription_events").insert({
      subscription_id: subscription.id,
      customer_id: customer.id,
      event_type: "paused_by_user",
      old_status: subscription.status,
      new_status: "paused",
      metadata: { effective_from: "next_billing_period" },
    });

    return NextResponse.json({
      success: true,
      message: "Subscription will pause at end of billing period",
    });
  } catch (error) {
    console.error("Error pausing subscription:", error);
    return NextResponse.json(
      { error: "Failed to pause subscription" },
      { status: 500 }
    );
  }
}
