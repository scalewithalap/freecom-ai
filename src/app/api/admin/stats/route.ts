import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/admin/stats - Get dashboard statistics with optional date range filter
export async function GET(request: NextRequest) {
  const adminContext = await verifyAdmin();

  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    // Parse date range from query params
    const { searchParams } = new URL(request.url);
    const startDateParam = searchParams.get("startDate");
    const endDateParam = searchParams.get("endDate");

    const startDate = startDateParam ? new Date(startDateParam) : null;
    const endDate = endDateParam ? new Date(endDateParam) : null;

    // Get total orders (with date filter if provided)
    let ordersQuery = supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "completed");

    if (startDate) {
      ordersQuery = ordersQuery.gte("created_at", startDate.toISOString());
    }
    if (endDate) {
      ordersQuery = ordersQuery.lte("created_at", endDate.toISOString());
    }

    const { count: totalOrders } = await ordersQuery;

    // Get total revenue (with date filter if provided)
    let revenueQuery = supabase
      .from("orders")
      .select("total")
      .eq("status", "completed");

    if (startDate) {
      revenueQuery = revenueQuery.gte("created_at", startDate.toISOString());
    }
    if (endDate) {
      revenueQuery = revenueQuery.lte("created_at", endDate.toISOString());
    }

    const { data: revenueData } = await revenueQuery;

    const totalRevenue =
      revenueData?.reduce((sum, order) => sum + (order.total || 0), 0) || 0;

    // Get total customers (with date filter if provided)
    let customersQuery = supabase
      .from("customers")
      .select("*", { count: "exact", head: true });

    if (startDate) {
      customersQuery = customersQuery.gte(
        "created_at",
        startDate.toISOString()
      );
    }
    if (endDate) {
      customersQuery = customersQuery.lte("created_at", endDate.toISOString());
    }

    const { count: totalCustomers } = await customersQuery;

    // Get recent orders (with date filter if provided)
    let recentOrdersQuery = supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(10);

    if (startDate) {
      recentOrdersQuery = recentOrdersQuery.gte(
        "created_at",
        startDate.toISOString()
      );
    }
    if (endDate) {
      recentOrdersQuery = recentOrdersQuery.lte(
        "created_at",
        endDate.toISOString()
      );
    }

    const { data: recentOrders } = await recentOrdersQuery;

    // Enrich orders with customer email
    const ordersWithCustomers = await Promise.all(
      (recentOrders || []).map(async (order) => {
        let customerEmail: string | null | undefined = order.buyer_email;
        if (order.customer_id && !customerEmail) {
          const { data: customer } = await supabase
            .from("customers")
            .select("email")
            .eq("id", order.customer_id)
            .single();
          customerEmail = customer?.email;
        }
        return { ...order, customer_email: customerEmail };
      })
    );

    // Get pending orders (with date filter if provided)
    let pendingQuery = supabase
      .from("orders")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending");

    if (startDate) {
      pendingQuery = pendingQuery.gte("created_at", startDate.toISOString());
    }
    if (endDate) {
      pendingQuery = pendingQuery.lte("created_at", endDate.toISOString());
    }

    const { count: pendingOrders } = await pendingQuery;

    // Calculate comparison values (previous period)
    let lastPeriodRevenue = 0;
    let lastPeriodOrders = 0;
    let lastPeriodCustomers = 0;

    if (startDate && endDate) {
      const periodLength = endDate.getTime() - startDate.getTime();
      const prevStartDate = new Date(startDate.getTime() - periodLength);
      const prevEndDate = new Date(startDate.getTime() - 1);

      // Previous period revenue
      const { data: prevRevenueData } = await supabase
        .from("orders")
        .select("total")
        .eq("status", "completed")
        .gte("created_at", prevStartDate.toISOString())
        .lte("created_at", prevEndDate.toISOString());

      lastPeriodRevenue =
        prevRevenueData?.reduce((sum, order) => sum + (order.total || 0), 0) ||
        0;

      // Previous period orders
      const { count: prevOrders } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("status", "completed")
        .gte("created_at", prevStartDate.toISOString())
        .lte("created_at", prevEndDate.toISOString());

      lastPeriodOrders = prevOrders || 0;

      // Previous period customers
      const { count: prevCustomers } = await supabase
        .from("customers")
        .select("*", { count: "exact", head: true })
        .gte("created_at", prevStartDate.toISOString())
        .lte("created_at", prevEndDate.toISOString());

      lastPeriodCustomers = prevCustomers || 0;
    }

    return NextResponse.json({
      stats: {
        totalOrders: totalOrders || 0,
        totalRevenue,
        totalCustomers: totalCustomers || 0,
        todayOrders:
          recentOrders?.filter((o) => {
            if (!o.created_at) return false;
            const orderDate = new Date(o.created_at);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            return orderDate >= today;
          }).length || 0,
        todayRevenue:
          recentOrders
            ?.filter((o) => {
              if (!o.created_at) return false;
              const orderDate = new Date(o.created_at);
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              return orderDate >= today && o.status === "completed";
            })
            .reduce((sum, o) => sum + (o.total || 0), 0) || 0,
        pendingOrders: pendingOrders || 0,
        // Comparison values
        lastMonthRevenue: lastPeriodRevenue,
        lastMonthOrders: lastPeriodOrders,
        lastMonthCustomers: lastPeriodCustomers,
      },
      recentOrders: ordersWithCustomers || [],
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch statistics" },
      { status: 500 }
    );
  }
}
