import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function POST(req: Request) {
  try {
    const { siteName, primaryColor, description } = await req.json();

    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ success: false, error: "Server configuration error" }, { status: 500 });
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
        primaryColorHover: primaryColor, // Simple fallback for hover
        accentColor: "#f5a623", // Default accent
        logoUrl: "/Logo.png"
      }
    });

    // Update Site Identity
    await supabase.from("system_settings").upsert({
      key: "site_identity",
      value: {
        name: siteName,
        tagline: description,
        description: description
      }
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
