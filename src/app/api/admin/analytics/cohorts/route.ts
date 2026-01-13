import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ error: "Server config error" }, { status: 500 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  // This is a complex query to calculate retention cohorts.
  // We group customers by their "First Purchase Month" (cohort_month)
  // Then we count how many distinct customers from that cohort made a purchase in subsequent months (activity_month).

  // Note: supabase-js RPC is usually better for this, but we can do it with raw SQL via pg (if we had connection string) or try to construct it.
  // Since we don't have the connection string here (it's in env vars for pg, but let's try to stick to standard patterns if possible).
  // Actually, we do have access to `pg` if we want, but sticking to supabase client is preferred if we can.
  // BUT, Supabase client can't do complex GROUP BY aggregations easily without Views or RPC.

  // Strategy: We will create a View in the database via migration runner later, OR we can fetch raw data and aggregate in JS (not scalable but okay for MVP).
  // Given "High Ticket" requirement, let's try to do it robustly. Since I can't create a view right now without migration runner, I'll aggregate in JS for now, fetching optimized columns.

  const { data: orders, error } = await supabase
    .from("orders")
    .select("customer_id, created_at")
    .eq("status", "completed")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // 1. Determine Cohort for each Customer (Month of first purchase)
  const customerCohorts: Record<string, string> = {};
  const cohorts: Record<string, { total: number, retention: Record<number, number> }> = {};

  orders.forEach(order => {
    const month = order.created_at.substring(0, 7); // YYYY-MM
    if (!customerCohorts[order.customer_id]) {
      customerCohorts[order.customer_id] = month;
      if (!cohorts[month]) {
        cohorts[month] = { total: 0, retention: {} };
      }
      cohorts[month].total++;
      // Month 0 retention is always 100% (technically) or just the count
      cohorts[month].retention[0] = (cohorts[month].retention[0] || 0) + 1;
    }
  });

  // 2. Calculate Retention
  orders.forEach(order => {
    const cohortMonth = customerCohorts[order.customer_id];
    const activityMonth = order.created_at.substring(0, 7);

    if (cohortMonth && activityMonth > cohortMonth) {
      // Calculate month difference
      const d1 = new Date(cohortMonth + "-01");
      const d2 = new Date(activityMonth + "-01");
      const monthsDiff = (d2.getFullYear() - d1.getFullYear()) * 12 + (d2.getMonth() - d1.getMonth());

      // We need to count UNIQUE customers per month index
      // This simple loop overcounts if user bought 2x in month 3.
      // Refactoring to Set logic below.
    }
  });

  // Refined Aggregation
  const cohortData: any = {}; // { '2023-01': { size: 50, activity: { 0: 50, 1: 20... } } }

  // Step A: Build Cohort Map
  const tempCohorts: Record<string, Set<string>> = {};

  // Find first purchase for everyone
  const firstPurchase: Record<string, string> = {};
  orders.forEach(o => {
    const cid = o.customer_id;
    if (!firstPurchase[cid]) firstPurchase[cid] = o.created_at;
  });

  // Assign to cohorts
  Object.entries(firstPurchase).forEach(([cid, date]) => {
    const month = date.substring(0, 7);
    if (!tempCohorts[month]) tempCohorts[month] = new Set();
    tempCohorts[month].add(cid);
  });

  // Step B: Calculate Activity
  Object.entries(tempCohorts).forEach(([month, userSet]) => {
    cohortData[month] = {
      month,
      size: userSet.size,
      retention: {}
    };

    userSet.forEach(cid => {
      // Find all orders for this user
      const userOrders = orders.filter((o: any) => o.customer_id === cid);
      const activeMonths = new Set(userOrders.map((o: any) => o.created_at.substring(0, 7)));

      activeMonths.forEach(actMonth => {
        const d1 = new Date(month + "-01");
        const d2 = new Date(actMonth + "-01");
        const diff = (d2.getFullYear() - d1.getFullYear()) * 12 + (d2.getMonth() - d1.getMonth());

        if (diff >= 0) {
           cohortData[month].retention[diff] = (cohortData[month].retention[diff] || 0) + 1;
        }
      });
    });
  });

  // Transform to array and sort
  const result = Object.values(cohortData).sort((a: any, b: any) => b.month.localeCompare(a.month));

  return NextResponse.json({ cohorts: result });
}
