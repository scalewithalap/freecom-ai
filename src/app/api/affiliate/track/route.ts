import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/affiliate/track - Record a referral click and return tracking response
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { referral_code, landing_page, referrer_url } = body;

    if (!referral_code) {
      return NextResponse.json(
        { error: "Missing referral code" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Find affiliate by referral code
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: affiliate } = await (supabase as any)
      .from("affiliates")
      .select("id, status")
      .eq("referral_code", referral_code.toUpperCase())
      .single();

    if (!affiliate) {
      return NextResponse.json(
        { error: "Invalid referral code" },
        { status: 404 }
      );
    }

    if (affiliate.status !== "approved") {
      return NextResponse.json(
        { error: "Affiliate not active" },
        { status: 400 }
      );
    }

    // Get IP and user agent from request
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0] ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = request.headers.get("user-agent") || "";

    // Record referral click
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: referralError } = await (supabase as any)
      .from("affiliate_referrals")
      .insert({
        affiliate_id: affiliate.id,
        referral_code: referral_code.toUpperCase(),
        ip_address: ip,
        user_agent: userAgent,
        landing_page: landing_page || "/",
        referrer_url: referrer_url || null,
      });

    if (referralError) {
      console.error("Error recording referral:", referralError);
    }

    // Increment affiliate click count
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: currentAffiliate } = await (supabase as any)
      .from("affiliates")
      .select("total_clicks")
      .eq("id", affiliate.id)
      .single();

    if (currentAffiliate) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any)
        .from("affiliates")
        .update({
          total_clicks: (currentAffiliate.total_clicks || 0) + 1,
        })
        .eq("id", affiliate.id);
    }

    // Create response with cookie
    const response = NextResponse.json({
      success: true,
      tracked: true,
    });

    // Set cookie for 30-day attribution window
    response.cookies.set("affiliate_ref", referral_code.toUpperCase(), {
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("Error tracking referral:", error);
    return NextResponse.json(
      { error: "Failed to track referral" },
      { status: 500 }
    );
  }
}

// GET /api/affiliate/track - Check if referral is active
export async function GET(request: NextRequest) {
  const referralCode = request.cookies.get("affiliate_ref")?.value;

  return NextResponse.json({
    hasReferral: !!referralCode,
    referralCode: referralCode || null,
  });
}
