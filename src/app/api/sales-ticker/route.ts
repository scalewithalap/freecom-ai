import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Force dynamic rendering to prevent caching
export const dynamic = "force-dynamic";
export const revalidate = 0;

interface TickerNotification {
  id: string;
  location: string;
  product_name: string;
  image_url: string | null;
  slug: string | null;
  item_type: "product" | "bundle";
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

    // If ticker is disabled, return empty immediately
    if (settings && settings.enabled === false) {
      console.log("[PublicSalesTicker] Ticker is disabled, returning empty");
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

    // Fetch all products and bundles for lookup (for enriching notifications with images/slugs)
    const { data: allProducts } = await (supabase as any)
      .from("products")
      .select("id, name, slug, image_url")
      .eq("is_active", true);

    const { data: allBundles } = await (supabase as any)
      .from("bundles")
      .select("id, name, slug, image_url")
      .eq("is_active", true);

    // Create lookup maps for quick access
    const productMap = new Map<string, { slug: string; image_url: string }>();
    const bundleMap = new Map<string, { slug: string; image_url: string }>();

    (allProducts || []).forEach(
      (p: { name: string; slug: string; image_url: string }) => {
        productMap.set(p.name.toLowerCase(), {
          slug: p.slug,
          image_url: p.image_url,
        });
      }
    );

    (allBundles || []).forEach(
      (b: { name: string; slug: string; image_url: string }) => {
        bundleMap.set(b.name.toLowerCase(), {
          slug: b.slug,
          image_url: b.image_url,
        });
      }
    );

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
          const nameLower = entry.product_name.toLowerCase();

          // Try to find in products first, then bundles
          const productData = productMap.get(nameLower);
          const bundleData = bundleMap.get(nameLower);

          const itemData = productData || bundleData;
          const itemType = productData
            ? "product"
            : bundleData
              ? "bundle"
              : "product";

          notifications.push({
            id: entry.id,
            location: entry.location,
            product_name: entry.product_name,
            image_url: itemData?.image_url || null,
            slug: itemData?.slug || null,
            item_type: itemType,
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
            const productName = items[0].product_name;
            const nameLower = productName.toLowerCase();

            // Lookup product/bundle data for image and slug
            const productData = productMap.get(nameLower);
            const bundleData = bundleMap.get(nameLower);
            const itemData = productData || bundleData;
            const itemType = productData
              ? "product"
              : bundleData
                ? "bundle"
                : "product";

            // Use random location for privacy
            const randomLocation =
              locations[Math.floor(Math.random() * locations.length)];
            notifications.push({
              id: `real-${order.id}`,
              location: randomLocation,
              product_name: productName,
              image_url: itemData?.image_url || null,
              slug: itemData?.slug || null,
              item_type: itemType,
              is_real: true,
              timestamp: order.created_at,
            });
          }
        }
      }
    }

    // Shuffle notifications for variety
    const shuffled = notifications.sort(() => Math.random() - 0.5);

    // If no notifications, provide demo fallback data (only if enabled)
    let finalNotifications = shuffled.slice(0, 15);
    const isEnabled = settings?.enabled !== false;
    if (finalNotifications.length === 0 && isEnabled) {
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

      // Try to get real product data for demo, or use defaults
      finalNotifications = demoProducts.slice(0, 4).map((name, i) => {
        const nameLower = name.toLowerCase();
        const productData = productMap.get(nameLower);
        const bundleData = bundleMap.get(nameLower);
        const itemData = productData || bundleData;

        return {
          id: `demo-${i}`,
          location: demoLocations[i % demoLocations.length],
          product_name: name,
          image_url: itemData?.image_url || null,
          slug:
            itemData?.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          item_type: (productData
            ? "product"
            : bundleData
              ? "bundle"
              : "product") as "product" | "bundle",
          is_real: false,
          timestamp: new Date(
            Date.now() - (i * 5 + 1) * 60 * 1000
          ).toISOString(),
        };
      });
    }

    return NextResponse.json({
      enabled: isEnabled,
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
