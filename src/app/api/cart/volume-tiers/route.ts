import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface VolumeTierSettings {
  enabled: boolean;
  tiers: {
    minItems: number;
    maxItems: number | null;
    discountPercent: number;
    label: string;
  }[];
}

// GET /api/cart/volume-tiers - Get volume tier settings (public)
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Fetch volume tier settings from site_settings
    const { data: settings, error } = await (supabase as any)
      .from("site_settings")
      .select("key, value")
      .like("key", "volume_%");

    if (error) throw error;

    // Transform to settings map
    const settingsMap: Record<string, number | boolean | string> = {};
    (settings || []).forEach(
      (s: { key: string; value: { value: unknown } }) => {
        settingsMap[s.key] = s.value?.value as number | boolean | string;
      }
    );

    // Check if volume tiers are enabled (default: true)
    const enabled = settingsMap["volume_tiers_enabled"] !== false;

    if (!enabled) {
      return NextResponse.json({
        enabled: false,
        tiers: [],
      });
    }

    // Build tiers from settings (with defaults if not set)
    const tiers = [
      {
        minItems: (settingsMap["volume_tier_1_min"] as number) ?? 3,
        maxItems: (settingsMap["volume_tier_1_max"] as number) ?? 4,
        discountPercent: (settingsMap["volume_tier_1_discount"] as number) ?? 5,
        label: (settingsMap["volume_tier_1_label"] as string) ?? "Starter Pack",
      },
      {
        minItems: (settingsMap["volume_tier_2_min"] as number) ?? 5,
        maxItems: (settingsMap["volume_tier_2_max"] as number) ?? 7,
        discountPercent:
          (settingsMap["volume_tier_2_discount"] as number) ?? 10,
        label: (settingsMap["volume_tier_2_label"] as string) ?? "Power Pack",
      },
      {
        minItems: (settingsMap["volume_tier_3_min"] as number) ?? 8,
        maxItems: null, // Tier 3 has no max
        discountPercent:
          (settingsMap["volume_tier_3_discount"] as number) ?? 15,
        label:
          (settingsMap["volume_tier_3_label"] as string) ?? "Ultimate Pack",
      },
    ];

    return NextResponse.json({
      enabled: true,
      tiers,
    });
  } catch (error) {
    console.error("Error fetching volume tier settings:", error);
    // Return defaults on error
    return NextResponse.json({
      enabled: true,
      tiers: [
        { minItems: 3, maxItems: 4, discountPercent: 5, label: "Starter Pack" },
        { minItems: 5, maxItems: 7, discountPercent: 10, label: "Power Pack" },
        {
          minItems: 8,
          maxItems: null,
          discountPercent: 15,
          label: "Ultimate Pack",
        },
      ],
    });
  }
}
