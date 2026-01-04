/**
 * GET /api/subscription/plans
 * Returns available subscription plans
 * Query params:
 *   - ai=true: Filter for AI subscription plans only
 */

import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { dbRowToSubscriptionPlan } from "@/lib/subscription/types";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const aiOnly = searchParams.get("ai") === "true";

    const supabase = createServerSupabaseClient();

    // Build query
    let query = (supabase as any)
      .from("subscription_plans")
      .select("*")
      .eq("is_active", true);

    // Filter for AI plans if requested
    if (aiOnly) {
      query = query.eq("includes_ai_features", true);
    }

    const { data: plans, error } = await query.order("display_order", {
      ascending: true,
    });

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
