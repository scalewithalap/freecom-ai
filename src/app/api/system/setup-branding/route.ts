import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { siteName, primaryColor, description, currency } = await req.json();

    if (
      !process.env.NEXT_PUBLIC_SUPABASE_URL ||
      !process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      return NextResponse.json(
        { success: false, error: "Server configuration error" },
        { status: 500 }
      );
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    // Update Branding
    await supabase.from("system_settings").upsert({
      key: "branding",
      value: {
        primaryColor,
        secondaryColor: primaryColor, // Simple fallback for hover
        accentColor: "#f5a623", // Default accent
        logoUrl: "/logo.png",
      },
    });

    // Update Site Identity
    await supabase.from("system_settings").upsert({
      key: "site_identity",
      value: {
        name: siteName,
        tagline: description,
        description: description,
      },
    });

    // Update Currency
    if (currency) {
      const currencyMap: Record<string, any> = {
        USD: { code: "USD", symbol: "$", locale: "en-US" },
        EUR: { code: "EUR", symbol: "€", locale: "de-DE" },
        GBP: { code: "GBP", symbol: "£", locale: "en-GB" },
        INR: { code: "INR", symbol: "₹", locale: "en-IN" },
        CAD: { code: "CAD", symbol: "$", locale: "en-CA" },
        AUD: { code: "AUD", symbol: "$", locale: "en-AU" },
      };

      await supabase.from("system_settings").upsert({
        key: "currency",
        value: currencyMap[currency] || currencyMap["USD"],
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
