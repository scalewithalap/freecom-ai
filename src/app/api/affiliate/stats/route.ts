import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";

// GET /api/affiliate/stats - Get affiliate dashboard stats
export async function GET(request: NextRequest) {
  const { userId } = await auth();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const period = searchParams.get("period") || "30"; // days
  const periodDays = parseInt(period);

  const supabase = createServerSupabaseClient();

  // Get affiliate
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: affiliate, error } = await (supabase as any)
    .from("affiliates")
    .select("*")
    .eq("clerk_id", userId)
    .single();

  if (error || !affiliate) {
    return NextResponse.json({ error: "Affiliate not found" }, { status: 404 });
  }

  // Calculate date range
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - periodDays);

  // Get clicks in period
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: referrals, count: clicksInPeriod } = await (supabase as any)
    .from("affiliate_referrals")
    .select("*", { count: "exact" })
    .eq("affiliate_id", affiliate.id)
    .gte("created_at", startDate.toISOString());

  const conversionsInPeriod =
    referrals?.filter((r: { converted: boolean }) => r.converted).length || 0;

  // Get commissions in period
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: commissions } = await (supabase as any)
    .from("affiliate_commissions")
    .select("*")
    .eq("affiliate_id", affiliate.id)
    .gte("created_at", startDate.toISOString());

  let earningsInPeriod = 0;
  let pendingInPeriod = 0;
  const commissionsByStatus = { pending: 0, approved: 0, paid: 0, reversed: 0 };

  if (commissions) {
    for (const c of commissions) {
      const amount = parseFloat(c.commission_amount || "0");
      earningsInPeriod += amount;
      if (c.status === "pending") pendingInPeriod += amount;
      commissionsByStatus[c.status as keyof typeof commissionsByStatus]++;
    }
  }

  // Get daily stats for chart (last X days)
  const dailyStats: {
    date: string;
    clicks: number;
    conversions: number;
    earnings: number;
  }[] = [];

  for (let i = periodDays - 1; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateStr = date.toISOString().split("T")[0];

    const dayClicks =
      referrals?.filter((r: { created_at: string }) =>
        r.created_at.startsWith(dateStr)
      ).length || 0;

    const dayConversions =
      referrals?.filter(
        (r: { created_at: string; converted: boolean }) =>
          r.created_at.startsWith(dateStr) && r.converted
      ).length || 0;

    const dayEarnings =
      commissions
        ?.filter((c: { created_at: string }) =>
          c.created_at.startsWith(dateStr)
        )
        .reduce(
          (sum: number, c: { commission_amount: string }) =>
            sum + parseFloat(c.commission_amount || "0"),
          0
        ) || 0;

    dailyStats.push({
      date: dateStr,
      clicks: dayClicks,
      conversions: dayConversions,
      earnings: dayEarnings,
    });
  }

  // Get recent commissions
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: recentCommissions } = await (supabase as any)
    .from("affiliate_commissions")
    .select("*, orders(order_id, total)")
    .eq("affiliate_id", affiliate.id)
    .order("created_at", { ascending: false })
    .limit(10);

  return NextResponse.json({
    overview: {
      totalEarnings: parseFloat(affiliate.total_earnings || "0"),
      pendingBalance: parseFloat(affiliate.pending_balance || "0"),
      paidOut: parseFloat(affiliate.paid_out || "0"),
      totalClicks: affiliate.total_clicks || 0,
      totalConversions: affiliate.total_conversions || 0,
      conversionRate:
        affiliate.total_clicks > 0
          ? (
              (affiliate.total_conversions / affiliate.total_clicks) *
              100
            ).toFixed(2)
          : 0,
      commissionRate: affiliate.commission_rate,
    },
    period: {
      days: periodDays,
      clicks: clicksInPeriod || 0,
      conversions: conversionsInPeriod,
      earnings: earningsInPeriod,
      pending: pendingInPeriod,
    },
    commissionsByStatus,
    dailyStats,
    recentCommissions: recentCommissions || [],
    referralCode: affiliate.referral_code,
    referralLink: `${process.env.NEXT_PUBLIC_SITE_URL || "https://zeroheadache.co"}?ref=${affiliate.referral_code}`,
  });
}
