/**
 * Public AI Features API
 * GET - List all active AI features (read-only, no admin auth required)
 */

import { NextResponse } from "next/server";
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
  href: string | null;
  icon_key: string | null;
  display_order: number;
}

// GET - List all active AI features (public read access)
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    const { data: features, error } = await (supabase as any)
      .from("ai_feature_config")
      .select(
        "id, feature_key, name, description, credits_per_use, min_tier, is_active, href, icon_key, display_order"
      )
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      // If table doesn't exist, return empty array instead of error
      if (error.code === "42P01") {
        return NextResponse.json({ features: [] });
      }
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
