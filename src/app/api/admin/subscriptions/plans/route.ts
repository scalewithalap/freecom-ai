/**
 * Admin Subscription Plans API
 * GET - List all subscription plans
 * POST - Create a new plan
 * PUT - Update an existing plan
 * DELETE - Delete a plan
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Admin email check (should match your layout.tsx admin check)
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase());

async function isAdmin(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerSupabaseClient();
  const { data: customer } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("customers")
    .select("email")
    .eq("clerk_id", userId)
    .single();

  return customer?.email
    ? ADMIN_EMAILS.includes(customer.email.toLowerCase())
    : false;
}

export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const supabase = createServerSupabaseClient();

    const { data: plans, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("subscription_plans")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ plans: plans || [] });
  } catch (error) {
    console.error("Error fetching subscription plans:", error);
    return NextResponse.json(
      { error: "Failed to fetch subscription plans" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const supabase = createServerSupabaseClient();

    // Validate required fields
    if (!body.name || !body.slug) {
      return NextResponse.json(
        { error: "Name and slug are required" },
        { status: 400 }
      );
    }

    const planData = {
      name: body.name,
      slug: body.slug,
      description: body.description || null,
      price: body.price || 0,
      currency: body.currency || "USD",
      billing_interval: body.billing_interval || "month",
      billing_interval_count: 1,
      tier_slug: body.tier_slug || "starter",
      monthly_credits: body.monthly_credits || 0,
      discount_percent: body.discount_percent || 0,
      store_discount_percent: body.store_discount_percent || 0,
      has_exclusive_access: body.has_exclusive_access || false,
      has_priority_support: body.has_priority_support || false,
      includes_ai_features: body.includes_ai_features !== false,
      is_popular: body.is_popular || false,
      is_active: body.is_active !== false,
      display_order: body.display_order || 0,
      features: body.features || [],
      paddle_price_id: body.paddle_price_id || null,
    };

    const { data, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("subscription_plans")
      .insert(planData)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ plan: data });
  } catch (error: unknown) {
    console.error("Error creating subscription plan:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to create subscription plan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const supabase = createServerSupabaseClient();

    if (!body.id) {
      return NextResponse.json(
        { error: "Plan ID is required" },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};

    // Only include fields that are present in the body
    const allowedFields = [
      "name",
      "slug",
      "description",
      "price",
      "currency",
      "billing_interval",
      "tier_slug",
      "monthly_credits",
      "discount_percent",
      "store_discount_percent",
      "has_exclusive_access",
      "has_priority_support",
      "includes_ai_features",
      "is_popular",
      "is_active",
      "display_order",
      "features",
      "paddle_price_id",
    ];

    for (const field of allowedFields) {
      if (field in body) {
        updateData[field] = body[field];
      }
    }

    updateData.updated_at = new Date().toISOString();

    const { data, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("subscription_plans")
      .update(updateData)
      .eq("id", body.id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ plan: data });
  } catch (error: unknown) {
    console.error("Error updating subscription plan:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update subscription plan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const planId = searchParams.get("id");

    if (!planId) {
      return NextResponse.json(
        { error: "Plan ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if any active subscriptions use this plan
    const { data: activeSubscriptions } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("subscriptions")
      .select("id")
      .eq("plan_id", planId)
      .eq("status", "active")
      .limit(1);

    if (activeSubscriptions && activeSubscriptions.length > 0) {
      return NextResponse.json(
        { error: "Cannot delete plan with active subscriptions" },
        { status: 400 }
      );
    }

    const { error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("subscription_plans")
      .delete()
      .eq("id", planId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting subscription plan:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete subscription plan";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
