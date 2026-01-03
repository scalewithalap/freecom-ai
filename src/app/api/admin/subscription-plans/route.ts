import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

interface SubscriptionPlanUpdate {
  id: string;
  paddle_price_id?: string;
  price?: number;
  discount_percent?: number;
  is_active?: boolean;
  is_popular?: boolean;
  features?: string[];
}

// GET /api/admin/subscription-plans - Get all subscription plans
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data: plans, error } = await (supabase as any)
      .from("subscription_plans")
      .select("*")
      .order("billing_interval", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ plans: plans || [] });
  } catch (error) {
    console.error("Error fetching subscription plans:", error);
    return NextResponse.json(
      { error: "Failed to fetch plans" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/subscription-plans - Update a subscription plan
export async function PUT(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body: SubscriptionPlanUpdate = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: "Plan ID required" }, { status: 400 });
    }

    // Only allow specific fields to be updated
    const allowedFields = [
      "paddle_price_id",
      "price",
      "discount_percent",
      "is_active",
      "is_popular",
      "features",
    ];
    const sanitizedUpdates: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(updates)) {
      if (allowedFields.includes(key) && value !== undefined) {
        sanitizedUpdates[key] = value;
      }
    }

    if (Object.keys(sanitizedUpdates).length === 0) {
      return NextResponse.json(
        { error: "No valid updates provided" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: plan, error } = await (supabase as any)
      .from("subscription_plans")
      .update({ ...sanitizedUpdates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_subscription_plan",
      targetType: "subscription_plan",
      targetId: id,
      newValue: sanitizedUpdates,
    });

    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Error updating subscription plan:", error);
    return NextResponse.json(
      { error: "Failed to update plan" },
      { status: 500 }
    );
  }
}
