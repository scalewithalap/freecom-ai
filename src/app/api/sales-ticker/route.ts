import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Force dynamic rendering to prevent caching
export const dynamic = "force-dynamic";
export const revalidate = 0;

interface TickerNotification {
  id: string;
  location: string;
  product_name: string;
  is_real: boolean;
  timestamp: string;
}

// GET /api/sales-ticker - Public endpoint to get ticker notifications
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const notifications: TickerNotification[] = [];

    // Fetch settings first - order by updated_at to get most recent, use limit(1) to handle duplicates
    const { data: settingsRows, error: settingsError } = await (supabase as any)
      .from("sales_ticker_settings")
      .select("*")
      .order("updated_at", { ascending: false })
      .limit(1);

    if (settingsError) {
      console.error(
        "[PublicSalesTicker] Error fetching settings:",
        settingsError
      );
    }

    const settings = settingsRows?.[0] || null;

    console.log("[PublicSalesTicker] Fetched settings from DB:", {
      interval_seconds: settings?.interval_seconds,
      display_duration_seconds: settings?.display_duration_seconds,
      max_notifications_per_session: settings?.max_notifications_per_session,
      position: settings?.position,
      enabled: settings?.enabled,
    });

    // Default response for disabled or missing settings
    const defaultResponse = {
      enabled: false,
      notifications: [],
      intervalSeconds: 6,
      displayDurationSeconds: 4,
      position: "bottom-left",
      animationStyle: "slide",
      maxNotificationsPerSession: 20,
      hideOnMobile: false,
      hideOnProductPage: false,
    };

    // If ticker is disabled, return empty
    if (settings && !settings.enabled) {
      return NextResponse.json(defaultResponse);
    }

    // Locations for real orders (randomized for privacy)
    const locations = [
      "New York",
      "London",
      "Sydney",
      "Toronto",
      "Los Angeles",
      "Chicago",
      "Miami",
      "Berlin",
      "Paris",
      "Tokyo",
      "Singapore",
      "Dubai",
      "Amsterdam",
      "Austin",
      "Seattle",
    ];

    // Fetch fake entries if enabled
    if (!settings || settings.show_fake_orders) {
      const { data: fakeEntries } = await (supabase as any)
        .from("sales_ticker")
        .select("*")
        .eq("is_active", true)
        .eq("is_fake", true)
        .order("created_at", { ascending: false })
        .limit(10);

      if (fakeEntries) {
        for (const entry of fakeEntries) {
          notifications.push({
            id: entry.id,
            location: entry.location,
            product_name: entry.product_name,
            is_real: false,
            timestamp: entry.created_at,
          });
        }
      }
    }

    // Fetch real recent orders if enabled
    if (!settings || settings.show_real_orders) {
      const oneDayAgo = new Date(
        Date.now() - 24 * 60 * 60 * 1000
      ).toISOString();

      const { data: recentOrders } = await (supabase as any)
        .from("orders")
        .select(
          `
          id,
          created_at,
          order_items (
            product_name
          )
        `
        )
        .eq("status", "completed")
        .gte("created_at", oneDayAgo)
        .order("created_at", { ascending: false })
        .limit(10);

      if (recentOrders) {
        for (const order of recentOrders) {
          const items = order.order_items || [];
          if (items.length > 0) {
            // Use random location for privacy
            const randomLocation =
              locations[Math.floor(Math.random() * locations.length)];
            notifications.push({
              id: `real-${order.id}`,
              location: randomLocation,
              product_name: items[0].product_name,
              is_real: true,
              timestamp: order.created_at,
            });
          }
        }
      }
    }

    // Shuffle notifications for variety
    const shuffled = notifications.sort(() => Math.random() - 0.5);

    // If no notifications, provide demo fallback data
    let finalNotifications = shuffled.slice(0, 15);
    if (finalNotifications.length === 0 && settings?.enabled !== false) {
      // Demo notifications when database is empty
      const demoProducts = [
        "AI Profit Mastery",
        "The MVP Playbook",
        "Notion Startup Templates",
        "Revenue Systems",
        "Prompt Engineering Pro",
        "Growth Hacker's Toolkit",
      ];
      const demoLocations = [
        "London",
        "New York",
        "Sydney",
        "Toronto",
        "Berlin",
        "Tokyo",
      ];

      finalNotifications = demoProducts.slice(0, 4).map((name, i) => ({
        id: `demo-${i}`,
        location: demoLocations[i % demoLocations.length],
        product_name: name,
        is_real: false,
        timestamp: new Date(Date.now() - (i * 5 + 1) * 60 * 1000).toISOString(),
      }));
    }

    return NextResponse.json({
      enabled: settings?.enabled !== false, // Default to true only if settings exist and enabled isn't false
      notifications: finalNotifications,
      intervalSeconds: settings?.interval_seconds || 6,
      displayDurationSeconds: settings?.display_duration_seconds || 4,
      position: settings?.position || "bottom-left",
      animationStyle: settings?.animation_style || "slide",
      maxNotificationsPerSession: settings?.max_notifications_per_session || 20,
      hideOnMobile: settings?.hide_on_mobile || false,
      hideOnProductPage: settings?.hide_on_product_page || false,
    });
  } catch (error) {
    console.error("Error fetching sales ticker:", error);
    return NextResponse.json({
      enabled: false,
      notifications: [],
      intervalSeconds: 6,
      displayDurationSeconds: 4,
      position: "bottom-left",
      animationStyle: "slide",
      maxNotificationsPerSession: 20,
      hideOnMobile: false,
      hideOnProductPage: false,
    });
  }
}
