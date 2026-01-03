import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// Default affiliate settings
const DEFAULT_AFFILIATE_SETTINGS = {
  commission_rate: 10,
  cookie_duration_days: 30,
  min_payout_threshold: 50,
};

// GET /api/admin/site-settings - Get site settings
export async function GET(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const category = new URL(req.url).searchParams.get("category");

    let query = (supabase as any).from("site_settings").select("*");

    // Filter by category prefix if provided
    if (category) {
      query = query.like("key", `${category}_%`);
    }

    const { data: settings, error } = await query;

    if (error) throw error;

    // Transform from array to object for easier use
    const settingsMap: Record<string, unknown> = {};
    (settings || []).forEach((s: { key: string; value: unknown }) => {
      settingsMap[s.key] = s.value;
    });

    // Merge with defaults for affiliate settings
    const affiliateSettings = {
      commission_rate:
        (settingsMap["affiliate_commission_rate"] as { value: number })
          ?.value ?? DEFAULT_AFFILIATE_SETTINGS.commission_rate,
      cookie_duration_days:
        (settingsMap["affiliate_cookie_duration_days"] as { value: number })
          ?.value ?? DEFAULT_AFFILIATE_SETTINGS.cookie_duration_days,
      min_payout_threshold:
        (settingsMap["affiliate_min_payout_threshold"] as { value: number })
          ?.value ?? DEFAULT_AFFILIATE_SETTINGS.min_payout_threshold,
    };

    return NextResponse.json({
      settings: settingsMap,
      affiliate: affiliateSettings,
    });
  } catch (error) {
    console.error("Error fetching site settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/site-settings - Update site settings
export async function PUT(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { settings } = body;

    if (!settings || typeof settings !== "object") {
      return NextResponse.json(
        { error: "Settings object required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Upsert each setting
    const updates = Object.entries(settings).map(async ([key, value]) => {
      // Validate key format (lowercase letters, numbers, and underscores only)
      if (!/^[a-z0-9_]+$/.test(key)) {
        throw new Error(`Invalid setting key: ${key}`);
      }

      const { error } = await (supabase as any)
        .from("site_settings")
        .upsert(
          { key, value: { value }, updated_at: new Date().toISOString() },
          { onConflict: "key" }
        );

      if (error) throw error;
    });

    await Promise.all(updates);

    // If affiliate commission rate was updated, sync it to all affiliates
    if (settings.affiliate_commission_rate !== undefined) {
      const newRate = Number(settings.affiliate_commission_rate);
      if (!isNaN(newRate) && newRate > 0) {
        const { error: affiliateUpdateError } = await (supabase as any)
          .from("affiliates")
          .update({
            commission_rate: newRate,
            updated_at: new Date().toISOString(),
          })
          .not("status", "eq", ""); // Update all affiliates

        if (affiliateUpdateError) {
          console.error(
            "Error updating affiliate commission rates:",
            affiliateUpdateError
          );
        } else {
          console.log(`Updated all affiliate commission rates to ${newRate}%`);
        }
      }
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_site_settings",
      targetType: "site_settings",
      newValue: settings,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error updating site settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
