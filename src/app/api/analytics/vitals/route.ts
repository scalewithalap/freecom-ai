/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/analytics/vitals - Collect web vitals data
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { metrics } = body;

    if (!metrics || !Array.isArray(metrics)) {
      return NextResponse.json({ error: "Invalid metrics" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();
    const userAgent = req.headers.get("user-agent") || "";

    // Insert metrics
    const records = metrics.map((metric: any) => ({
      metric_name: metric.name,
      metric_value: metric.value,
      page_url: metric.page || null,
      user_agent: userAgent.slice(0, 255),
      created_at: new Date().toISOString(),
    }));

    await (supabase as any).from("web_vitals").insert(records);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error logging web vitals:", error);
    return NextResponse.json({ success: false });
  }
}

// GET /api/analytics/vitals - Get web vitals summary (admin only)
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const days = parseInt(url.searchParams.get("days") || "7");

    const supabase = createServerSupabaseClient();

    const since = new Date();
    since.setDate(since.getDate() - days);

    // Get aggregate stats
    const { data: stats } = await (supabase as any)
      .from("web_vitals")
      .select("metric_name, metric_value")
      .gte("created_at", since.toISOString());

    if (!stats || stats.length === 0) {
      return NextResponse.json({ stats: {} });
    }

    // Calculate p75 for each metric
    const grouped: Record<string, number[]> = {};
    stats.forEach((s: { metric_name: string; metric_value: number }) => {
      if (!grouped[s.metric_name]) grouped[s.metric_name] = [];
      grouped[s.metric_name].push(s.metric_value);
    });

    const summary: Record<string, { p75: number; count: number }> = {};
    Object.entries(grouped).forEach(([name, values]) => {
      values.sort((a, b) => a - b);
      const p75Index = Math.floor(values.length * 0.75);
      summary[name] = {
        p75: values[p75Index] || 0,
        count: values.length,
      };
    });

    return NextResponse.json({ stats: summary });
  } catch (error) {
    console.error("Error fetching web vitals:", error);
    return NextResponse.json({ stats: {} });
  }
}
