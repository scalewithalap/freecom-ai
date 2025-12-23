import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";

// GET /api/affiliate/payouts - Get affiliate's payout history
export async function GET(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const offset = (page - 1) * limit;

  const supabase = createServerSupabaseClient();

  // Get affiliate
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: affiliate } = await (supabase as any)
    .from("affiliates")
    .select(
      "id, pending_balance, min_payout_threshold, payout_email, payout_method"
    )
    .eq("clerk_id", userId)
    .single();

  if (!affiliate) {
    return NextResponse.json({ error: "Affiliate not found" }, { status: 404 });
  }

  // Get payouts
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const {
    data: payouts,
    error,
    count,
  } = await (supabase as any)
    .from("affiliate_payouts")
    .select("*", { count: "exact" })
    .eq("affiliate_id", affiliate.id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("Error fetching payouts:", error);
    return NextResponse.json(
      { error: "Failed to fetch payouts" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    payouts,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
    payoutInfo: {
      availableBalance: parseFloat(affiliate.pending_balance || 0),
      minThreshold: parseFloat(affiliate.min_payout_threshold || 50),
      payoutEmail: affiliate.payout_email,
      payoutMethod: affiliate.payout_method,
      canRequestPayout:
        parseFloat(affiliate.pending_balance || 0) >=
        parseFloat(affiliate.min_payout_threshold || 50),
    },
  });
}

// POST /api/affiliate/payouts - Request a payout
export async function POST(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { amount, payout_email } = body;

    const supabase = createServerSupabaseClient();

    // Get affiliate
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: affiliate } = await (supabase as any)
      .from("affiliates")
      .select("*")
      .eq("clerk_id", userId)
      .single();

    if (!affiliate) {
      return NextResponse.json(
        { error: "Affiliate not found" },
        { status: 404 }
      );
    }

    if (affiliate.status !== "approved") {
      return NextResponse.json(
        { error: "Only approved affiliates can request payouts" },
        { status: 400 }
      );
    }

    const requestAmount = amount
      ? parseFloat(amount)
      : parseFloat(affiliate.pending_balance || 0);
    const pendingBalance = parseFloat(affiliate.pending_balance || 0);
    const minThreshold = parseFloat(affiliate.min_payout_threshold || 50);

    if (requestAmount > pendingBalance) {
      return NextResponse.json(
        {
          error: `Insufficient balance. Available: $${pendingBalance.toFixed(2)}`,
        },
        { status: 400 }
      );
    }

    if (requestAmount < minThreshold) {
      return NextResponse.json(
        { error: `Minimum payout is $${minThreshold.toFixed(2)}` },
        { status: 400 }
      );
    }

    // Check for pending payout request
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: pendingPayout } = await (supabase as any)
      .from("affiliate_payouts")
      .select("id")
      .eq("affiliate_id", affiliate.id)
      .eq("status", "pending")
      .single();

    if (pendingPayout) {
      return NextResponse.json(
        { error: "You already have a pending payout request" },
        { status: 400 }
      );
    }

    // Create payout request
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: payout, error } = await (supabase as any)
      .from("affiliate_payouts")
      .insert({
        affiliate_id: affiliate.id,
        amount: requestAmount,
        method: affiliate.payout_method,
        payout_email: payout_email || affiliate.payout_email,
        status: "pending",
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating payout request:", error);
      return NextResponse.json(
        { error: "Failed to create payout request" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message:
          "Payout request submitted successfully. We'll process it within 3-5 business days.",
        payout,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
