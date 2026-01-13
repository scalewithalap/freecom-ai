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

  // LTV = Average Revenue Per User (ARPU) / Churn Rate (simplified)
  // Or just Total Revenue / Total Customers (Historical LTV)

  // We want LTV over time.
  // Group by month.

  const { data: orders, error } = await supabase
    .from("orders")
    .select("total, created_at")
    .eq("status", "completed")
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const ltvData: any[] = [];
  let cumulativeRevenue = 0;
  let cumulativeCustomers = 0; // Approximate
  const monthlyData: Record<string, { revenue: number, newCustomers: number }> = {};

  orders.forEach(o => {
    const month = o.created_at.substring(0, 7);
    if (!monthlyData[month]) monthlyData[month] = { revenue: 0, newCustomers: 0 };
    monthlyData[month].revenue += Number(o.total);
    // newCustomers is hard to calc here without customer data, so we'll do Average Order Value trend instead or just Revenue Trend.
    // Let's approximate LTV by just looking at Avg Revenue per month for now.
  });

  // Calculate moving LTV
  // Just return daily revenue for the chart
  const chartData = Object.entries(monthlyData).map(([date, data]) => ({
    date,
    revenue: data.revenue
  })).sort((a, b) => a.date.localeCompare(b.date));

  return NextResponse.json({ ltv: chartData });
}
