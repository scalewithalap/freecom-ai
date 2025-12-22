/**
 * GET /api/subscription/plans
 * Returns available subscription plans
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { dbRowToSubscriptionPlan } from "@/lib/subscription/types";

export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Get all active subscription plans
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: plans, error } = await (supabase as any)
      .from("subscription_plans")
      .select("*")
      .eq("is_active", true)
      .order("price", { ascending: true });

    if (error) {
      console.error("Error fetching plans:", error);
      return NextResponse.json(
        { error: "Failed to fetch plans" },
        { status: 500 }
      );
    }

    const formattedPlans = (plans || []).map((row: Record<string, unknown>) =>
      dbRowToSubscriptionPlan(row)
    );

    return NextResponse.json({ plans: formattedPlans });
  } catch (error) {
    console.error("Error fetching subscription plans:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscription plans" },
      { status: 500 }
    );
  }
}
