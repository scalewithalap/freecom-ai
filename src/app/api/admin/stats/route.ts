import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/admin/stats - Get dashboard statistics
export async function GET() {
  const adminContext = await verifyAdmin();

  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    // Get total orders
    const { count: totalOrders } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "completed");

    // Get total revenue
    const { data: revenueData } = await supabase
      .from("orders")
      .select("total")
      .eq("status", "completed");

    const totalRevenue =
      revenueData?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;

    // Get total customers
    const { count: totalCustomers } = await supabase
      .from("customers")
      .select("*", { count: "exact", head: true });

    // Get recent orders
    const { data: recentOrders } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(5);

    // Get orders by status
    const { data: pendingOrders } = await supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending");

    // Get today's stats
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: todayOrders } = await supabase
      .from("orders")
      .select("total")
      .eq("status", "completed")
      .gte("created_at", today.toISOString());

    const todayRevenue =
      todayOrders?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;

    return NextResponse.json({
      stats: {
        totalOrders: totalOrders || 0,
        totalRevenue,
        totalCustomers: totalCustomers || 0,
        todayOrders: todayOrders?.length || 0,
        todayRevenue,
        pendingOrders: pendingOrders || 0,
      },
      recentOrders: recentOrders || [],
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch statistics" },
      { status: 500 }
    );
  }
}
