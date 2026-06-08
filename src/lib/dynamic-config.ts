import { createClient } from "@supabase/supabase-js";

// Cache for settings
let settingsCache: Record<string, any> | null = null;
let lastFetchTime = 0;
const CACHE_TTL = 60000; // 1 minute

export async function getSystemSettings() {
  const now = Date.now();

  // Return cached if valid
  if (settingsCache && now - lastFetchTime < CACHE_TTL) {
    return settingsCache;
  }

  // Fallback defaults in case DB is not ready or empty
  const defaults = {
    branding: {
      primaryColor: "#cb0000",
      secondaryColor: "#9810fa",
      accentColor: "#f5a623",
      logoUrl: "/logo.png",
    },
    site_identity: {
      name: "FreeCom AI",
      tagline: "The Production-Ready Stack",
      description: "Launch your SaaS today.",
    },
    currency: {
      code: "USD",
      symbol: "$",
      locale: "en-US",
    },
    features: {
      showBetaBadge: false,
      showNewsletter: true,
    },
  };

  try {
    // We need to use the service role key here if RLS is strict, or just public key if "public_read_system_settings" is active.
    // Since this runs on server, we should ideally use the service role client if available, or createClient with NEXT_PUBLIC vars.
    // However, to keep it simple and safe for client components (if imported there), we'll rely on the public policy.

    // Only fetch if we have the URL (prevent crash during build if env missing)
    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ) {
      console.warn("Missing Supabase Env Vars, using defaults");
      return defaults;
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    );

    const { data, error } = await supabase
      .from("system_settings")
      .select("key, value");

    if (error) {
      // Only log if the error object has properties to display
      if (Object.keys(error).length > 0) {
        console.warn("Failed to fetch system settings, using defaults:", error);
      }
      return defaults;
    }

    if (!data || data.length === 0) {
      return defaults;
    }

    // Convert array to object
    const settings: Record<string, any> = { ...defaults };
    data.forEach((row) => {
      settings[row.key] = row.value;
    });

    // Update cache
    settingsCache = settings;
    lastFetchTime = now;

    return settings;
  } catch (e) {
    console.error("Exception fetching settings:", e);
    return defaults;
  }
}

export function clearSettingsCache() {
  settingsCache = null;
  lastFetchTime = 0;
}
