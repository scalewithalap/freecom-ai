/**
 * Admin AI Features Configuration API
 * GET - List all AI features with credit costs
 * PUT - Update feature configuration
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface FeatureConfig {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  credits_per_use: number;
  min_tier: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// GET - List all AI features (admin only)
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

    const { data: features, error } = await (supabase as any)
      .from("ai_feature_config")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.error("Error fetching AI features:", error);
      return NextResponse.json(
        { error: "Failed to fetch features" },
        { status: 500 }
      );
    }

    return NextResponse.json({ features: (features as FeatureConfig[]) || [] });
  } catch (error) {
    console.error("Error in AI features GET:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update feature configuration
export async function PUT(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const {
      id,
      name,
      description,
      credits_per_use,
      min_tier,
      is_active,
      icon_key,
      href,
      display_order,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Feature ID required" },
        { status: 400 }
      );
    }

    if (
      credits_per_use !== undefined &&
      (credits_per_use < 0 || credits_per_use > 100)
    ) {
      return NextResponse.json(
        { error: "Credits per use must be between 0 and 100" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (credits_per_use !== undefined)
      updateData.credits_per_use = credits_per_use;
    if (min_tier !== undefined) updateData.min_tier = min_tier;
    if (is_active !== undefined) updateData.is_active = is_active;
    if (icon_key !== undefined) updateData.icon_key = icon_key;
    if (href !== undefined) updateData.href = href;
    if (display_order !== undefined) updateData.display_order = display_order;

    const { data: updated, error } = await (supabase as any)
      .from("ai_feature_config")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating AI feature:", error);
      return NextResponse.json(
        { error: "Failed to update feature" },
        { status: 500 }
      );
    }

    return NextResponse.json({ feature: updated as FeatureConfig });
  } catch (error) {
    console.error("Error in AI features PUT:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
