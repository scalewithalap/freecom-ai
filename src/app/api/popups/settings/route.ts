import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Default popup settings (fallback)
const DEFAULT_POPUP_SETTINGS = {
  enabled: true,
  delay_seconds: 10,
  title: "Get 10% Off Your First Order",
  description:
    "Join our newsletter and get exclusive tips, early access to new products, and a special discount on your first purchase.",
  button_text: "Get My 10% Off",
  success_title: "You're In! 🎉",
  success_message:
    "Thanks for subscribing! Check your inbox for your welcome email and exclusive discount code.",
  footer_text: "No spam, ever. Unsubscribe anytime.",
  // Advanced settings
  target_audience: "first_time",
  trigger_type: "time_delay",
  trigger_scroll_percent: 50,
  frequency: "once_per_user",
  cooldown_hours: 6,
  position: "center",
  animation: "fade",
  show_email_field: true,
  show_name_field: true,
};

// GET /api/popups/settings - Public endpoint to fetch active popup configuration
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Try to fetch from marketing_popups table first
    const { data: popup, error } = await (supabase as any)
      .from("marketing_popups")
      .select("*")
      .eq("is_active", true)
      .eq("target_audience", "first_time")
      .limit(1)
      .single();

    if (error || !popup) {
      // Fallback to site_settings for backwards compatibility
      const { data: settings } = await (supabase as any)
        .from("site_settings")
        .select("key, value")
        .like("key", "popup_%");

      if (settings && settings.length > 0) {
        const settingsMap: Record<string, unknown> = {};
        settings.forEach((s: { key: string; value: { value: unknown } }) => {
          const cleanKey = s.key.replace("popup_", "");
          settingsMap[cleanKey] = s.value?.value ?? s.value;
        });

        return NextResponse.json({
          ...DEFAULT_POPUP_SETTINGS,
          enabled: settingsMap.enabled ?? DEFAULT_POPUP_SETTINGS.enabled,
          delay_seconds:
            settingsMap.delay_seconds ?? DEFAULT_POPUP_SETTINGS.delay_seconds,
          title: settingsMap.title ?? DEFAULT_POPUP_SETTINGS.title,
          description:
            settingsMap.description ?? DEFAULT_POPUP_SETTINGS.description,
          button_text:
            settingsMap.button_text ?? DEFAULT_POPUP_SETTINGS.button_text,
        });
      }

      // Return defaults if nothing found
      return NextResponse.json(DEFAULT_POPUP_SETTINGS);
    }

    // Transform popup data to settings format
    const popupSettings = {
      enabled: popup.is_active,
      delay_seconds: popup.trigger_delay_seconds,
      title: popup.title,
      description: popup.description,
      button_text: popup.button_text,
      success_title: popup.success_title,
      success_message: popup.success_message,
      footer_text: popup.footer_text,
      // Advanced settings
      target_audience: popup.target_audience,
      trigger_type: popup.trigger_type,
      trigger_scroll_percent: popup.trigger_scroll_percent,
      frequency: popup.frequency,
      cooldown_hours: popup.cooldown_hours,
      position: popup.position,
      animation: popup.animation,
      show_email_field: popup.show_email_field,
      show_name_field: popup.show_name_field,
    };

    return NextResponse.json(popupSettings);
  } catch (error) {
    console.error("Error in popup settings API:", error);
    return NextResponse.json(DEFAULT_POPUP_SETTINGS);
  }
}
