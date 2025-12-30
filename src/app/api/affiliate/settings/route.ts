import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Default affiliate settings
const DEFAULT_SETTINGS = {
  commission_rate: 10,
  cookie_duration_days: 30,
  min_payout_threshold: 50,
};

// GET /api/affiliate/settings - Get public affiliate program settings
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Fetch affiliate-related settings from site_settings
    const { data: settings, error } = await (supabase as any)
      .from("site_settings")
      .select("key, value")
      .in("key", [
        "affiliate_commission_rate",
        "affiliate_cookie_duration_days",
        "affiliate_min_payout_threshold",
      ]);

    if (error) {
      console.error("Error fetching affiliate settings:", error);
      return NextResponse.json(DEFAULT_SETTINGS);
    }

    // Transform settings array to object
    const settingsMap: Record<string, number> = {};
    (settings || []).forEach(
      (s: { key: string; value: { value?: number } }) => {
        if (s.value?.value !== undefined) {
          // Remove 'affiliate_' prefix to get clean key names
          const cleanKey = s.key.replace("affiliate_", "");
          settingsMap[cleanKey] = Number(s.value.value);
        }
      }
    );

    return NextResponse.json({
      commission_rate:
        settingsMap.commission_rate ?? DEFAULT_SETTINGS.commission_rate,
      cookie_duration_days:
        settingsMap.cookie_duration_days ??
        DEFAULT_SETTINGS.cookie_duration_days,
      min_payout_threshold:
        settingsMap.min_payout_threshold ??
        DEFAULT_SETTINGS.min_payout_threshold,
    });
  } catch (error) {
    console.error("Error in affiliate settings:", error);
    return NextResponse.json(DEFAULT_SETTINGS);
  }
}
