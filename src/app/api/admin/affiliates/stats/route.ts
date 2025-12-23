import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";

// GET /api/admin/affiliates/stats - Overall affiliate program stats
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServerSupabaseClient();

  // Get affiliate counts by status
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: affiliates } = await (supabase as any)
    .from("affiliates")
    .select(
      "status, total_earnings, pending_balance, paid_out, total_clicks, total_conversions"
    );

  const statusCounts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    suspended: 0,
    total: affiliates?.length || 0,
  };

  let totalEarnings = 0;
  let pendingPayouts = 0;
  let paidOut = 0;
  let totalClicks = 0;
  let totalConversions = 0;

  if (affiliates) {
    for (const a of affiliates) {
      statusCounts[a.status as keyof typeof statusCounts]++;
      totalEarnings += parseFloat(a.total_earnings || 0);
      pendingPayouts += parseFloat(a.pending_balance || 0);
      paidOut += parseFloat(a.paid_out || 0);
      totalClicks += a.total_clicks || 0;
      totalConversions += a.total_conversions || 0;
    }
  }

  // Get recent commission activity (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: recentCommissions } = await (supabase as any)
    .from("affiliate_commissions")
    .select("commission_amount, status, created_at")
    .gte("created_at", thirtyDaysAgo.toISOString());

  let monthlyCommissions = 0;
  let pendingCommissions = 0;

  if (recentCommissions) {
    for (const c of recentCommissions) {
      monthlyCommissions += parseFloat(c.commission_amount || 0);
      if (c.status === "pending") {
        pendingCommissions += parseFloat(c.commission_amount || 0);
      }
    }
  }

  // Get top affiliates
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: topAffiliates } = await (supabase as any)
    .from("affiliates")
    .select("id, name, email, referral_code, total_earnings, total_conversions")
    .eq("status", "approved")
    .order("total_earnings", { ascending: false })
    .limit(5);

  return NextResponse.json({
    affiliates: statusCounts,
    earnings: {
      total: totalEarnings,
      pendingPayouts,
      paidOut,
      monthlyCommissions,
      pendingCommissions,
    },
    performance: {
      totalClicks,
      totalConversions,
      conversionRate:
        totalClicks > 0
          ? ((totalConversions / totalClicks) * 100).toFixed(2)
          : 0,
    },
    topAffiliates: topAffiliates || [],
  });
}
