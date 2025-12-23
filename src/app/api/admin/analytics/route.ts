/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface OrderWithItems {
  id: string;
  order_id: string;
  customer_id: string | null;
  total: number;
  status: string | null;
  created_at: string | null;
  order_items: {
    id: string;
    product_id: string;
    product_name: string;
    price: number;
  }[];
}

interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}

interface ProductPerformance {
  product_id: string;
  product_name: string;
  quantity: number;
  revenue: number;
}

interface CustomerMetrics {
  totalCustomers: number;
  newCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
  averageOrderValue: number;
  customerLifetimeValue: number;
}

// GET /api/admin/analytics - Get comprehensive analytics data
export async function GET(request: Request) {
  const adminContext = await verifyAdmin();

  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "daily"; // daily, weekly, monthly

    const supabase = createServerSupabaseClient();

    // Fetch all completed orders with items
    const { data: orders, error: ordersError } = await supabase
      .from("orders")
      .select(
        `
        id,
        order_id,
        customer_id,
        total,
        status,
        created_at,
        order_items (
          id,
          product_id,
          product_name,
          price
        )
      `
      )
      .eq("status", "completed")
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Error fetching orders:", ordersError);
      throw ordersError;
    }

    const completedOrders = (orders || []) as OrderWithItems[];

    // Fetch all customers
    const { data: customers, error: customersError } = await supabase
      .from("customers")
      .select("id, created_at");

    if (customersError) {
      console.error("Error fetching customers:", customersError);
      throw customersError;
    }

    // Calculate revenue by period
    const revenueData = calculateRevenueByPeriod(completedOrders, period);

    // Calculate best-selling products
    const bestSellingProducts = calculateBestSellingProducts(completedOrders);

    // Calculate conversion funnel (simplified - based on available data)
    const funnelData = calculateConversionFunnel(
      completedOrders,
      customers || []
    );

    // Calculate customer acquisition metrics
    const customerMetrics = calculateCustomerMetrics(
      completedOrders,
      customers || [],
      period
    );

    // Calculate underperforming products (views vs sales)
    const underperformingProducts = await calculateUnderperformingProducts(
      supabase,
      completedOrders
    );

    // Calculate subscriber metrics
    const subscriberMetrics = await calculateSubscriberMetrics(
      supabase,
      completedOrders
    );

    // Calculate summary stats
    const totalRevenue = completedOrders.reduce(
      (sum, order) => sum + (order.total || 0),
      0
    );
    const totalOrders = completedOrders.length;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    return NextResponse.json({
      summary: {
        totalRevenue,
        totalOrders,
        averageOrderValue,
        totalCustomers: customers?.length || 0,
      },
      revenueData,
      bestSellingProducts,
      funnelData,
      customerMetrics,
      underperformingProducts,
      subscriberMetrics,
      period,
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics data" },
      { status: 500 }
    );
  }
}

function calculateRevenueByPeriod(
  orders: OrderWithItems[],
  period: string
): RevenueDataPoint[] {
  const now = new Date();
  const dataPoints: Map<string, { revenue: number; orders: number }> =
    new Map();

  let days: number;
  let formatKey: (date: Date) => string;

  switch (period) {
    case "weekly":
      days = 84; // 12 weeks
      formatKey = (date: Date) => {
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return weekStart.toISOString().split("T")[0];
      };
      break;
    case "monthly":
      days = 365; // 12 months
      formatKey = (date: Date) => {
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      };
      break;
    default: // daily
      days = 30;
      formatKey = (date: Date) => date.toISOString().split("T")[0];
  }

  // Initialize all periods with zero values
  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    const key = formatKey(date);
    if (!dataPoints.has(key)) {
      dataPoints.set(key, { revenue: 0, orders: 0 });
    }
  }

  // Aggregate orders into periods
  for (const order of orders) {
    if (!order.created_at) continue;
    const orderDate = new Date(order.created_at);
    const key = formatKey(orderDate);
    const existing = dataPoints.get(key);
    if (existing) {
      existing.revenue += order.total || 0;
      existing.orders += 1;
    }
  }

  // Convert to array and sort
  const result: RevenueDataPoint[] = [];
  const sortedKeys = Array.from(dataPoints.keys()).sort();

  // Limit results based on period
  const limitedKeys =
    period === "weekly"
      ? sortedKeys.slice(-12)
      : period === "monthly"
        ? sortedKeys.slice(-12)
        : sortedKeys.slice(-30);

  for (const key of limitedKeys) {
    const data = dataPoints.get(key)!;
    result.push({
      date: key,
      revenue: Math.round(data.revenue * 100) / 100,
      orders: data.orders,
    });
  }

  return result;
}

function calculateBestSellingProducts(
  orders: OrderWithItems[]
): ProductPerformance[] {
  const productMap: Map<string, ProductPerformance> = new Map();

  for (const order of orders) {
    for (const item of order.order_items || []) {
      const existing = productMap.get(item.product_id);
      if (existing) {
        existing.quantity += 1;
        existing.revenue += item.price || 0;
      } else {
        productMap.set(item.product_id, {
          product_id: item.product_id,
          product_name: item.product_name,
          quantity: 1,
          revenue: item.price || 0,
        });
      }
    }
  }

  // Sort by quantity descending and take top 10
  return Array.from(productMap.values())
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 10)
    .map((p) => ({
      ...p,
      revenue: Math.round(p.revenue * 100) / 100,
    }));
}

function calculateConversionFunnel(
  orders: OrderWithItems[],
  customers: { id: string; created_at: string | null }[]
): {
  stage: string;
  value: number;
  percentage: number;
  isEstimated: boolean;
}[] {
  // Real data we have:
  const completedOrders = orders.length;
  const uniqueCustomers = customers.length;

  // Calculate unique customers who have made purchases
  const customersWithOrders = new Set(orders.map((o) => o.customer_id)).size;

  // For a digital product store, we can derive some useful metrics:
  // - Registered Users (customers who signed up)
  // - Customers who completed at least one purchase
  // - Total completed orders

  // Since we don't track visitors/cart in the database, we'll show what we CAN track
  // and mark visitor data as requiring analytics integration

  const stages = [
    {
      stage: "Registered Users",
      value: uniqueCustomers,
      isEstimated: false,
    },
    {
      stage: "Made a Purchase",
      value: customersWithOrders,
      isEstimated: false,
    },
    {
      stage: "Completed Orders",
      value: completedOrders,
      isEstimated: false,
    },
  ];

  // Calculate percentages based on registered users (first stage)
  const maxValue = stages[0].value || 1;
  return stages.map((s) => ({
    ...s,
    percentage: Math.round((s.value / maxValue) * 100),
  }));
}

function calculateCustomerMetrics(
  orders: OrderWithItems[],
  customers: { id: string; created_at: string | null }[],
  period: string
): CustomerMetrics {
  const now = new Date();
  let periodStart: Date;

  switch (period) {
    case "weekly":
      periodStart = new Date(now);
      periodStart.setDate(now.getDate() - 7);
      break;
    case "monthly":
      periodStart = new Date(now);
      periodStart.setMonth(now.getMonth() - 1);
      break;
    default:
      periodStart = new Date(now);
      periodStart.setDate(now.getDate() - 1);
  }

  // New customers in period
  const newCustomers = customers.filter(
    (c) => c.created_at && new Date(c.created_at) >= periodStart
  ).length;

  // Customers with multiple orders (repeat customers)
  const customerOrderCounts: Map<string, number> = new Map();
  for (const order of orders) {
    if (order.customer_id) {
      customerOrderCounts.set(
        order.customer_id,
        (customerOrderCounts.get(order.customer_id) || 0) + 1
      );
    }
  }

  const customersWithOrders = customerOrderCounts.size;
  const repeatCustomers = Array.from(customerOrderCounts.values()).filter(
    (count) => count > 1
  ).length;
  const repeatRate =
    customersWithOrders > 0 ? (repeatCustomers / customersWithOrders) * 100 : 0;

  // Average order value
  const totalRevenue = orders.reduce(
    (sum, order) => sum + (order.total || 0),
    0
  );
  const averageOrderValue =
    orders.length > 0 ? totalRevenue / orders.length : 0;

  // Customer lifetime value (total revenue / unique customers)
  const customerLifetimeValue =
    customersWithOrders > 0 ? totalRevenue / customersWithOrders : 0;

  return {
    totalCustomers: customers.length,
    newCustomers,
    repeatCustomers,
    repeatRate: Math.round(repeatRate * 10) / 10,
    averageOrderValue: Math.round(averageOrderValue * 100) / 100,
    customerLifetimeValue: Math.round(customerLifetimeValue * 100) / 100,
  };
}

interface UnderperformingProduct {
  product_id: string;
  product_name: string;
  views: number;
  sales: number;
  conversion_rate: number;
  price: number;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function calculateUnderperformingProducts(
  supabase: any,
  orders: OrderWithItems[]
): Promise<UnderperformingProduct[]> {
  try {
    // Get all products with their view counts
    const { data: products, error: productsError } = await supabase
      .from("products")
      .select("id, name, price, is_active")
      .eq("is_active", true);

    if (productsError || !products) {
      console.error("Error fetching products for analytics:", productsError);
      return [];
    }

    // Get view counts for each product
    const { data: viewCounts, error: viewsError } = await supabase
      .from("product_views")
      .select("product_id");

    if (viewsError) {
      console.error("Error fetching product views:", viewsError);
      // Continue without view data
    }

    // Count views per product
    const viewsMap: Map<string, number> = new Map();
    if (viewCounts) {
      for (const view of viewCounts) {
        viewsMap.set(view.product_id, (viewsMap.get(view.product_id) || 0) + 1);
      }
    }

    // Count sales per product from orders
    const salesMap: Map<string, number> = new Map();
    for (const order of orders) {
      for (const item of order.order_items || []) {
        salesMap.set(item.product_id, (salesMap.get(item.product_id) || 0) + 1);
      }
    }

    // Calculate underperforming products (views but low/no sales)
    const underperforming: UnderperformingProduct[] = [];

    for (const product of products) {
      const views = viewsMap.get(product.id) || 0;
      const sales = salesMap.get(product.id) || 0;
      const conversionRate = views > 0 ? (sales / views) * 100 : 0;

      // Include products with at least 5 views but low conversion (< 5%)
      // or products with 10+ views and 0 sales
      if ((views >= 5 && conversionRate < 5) || (views >= 10 && sales === 0)) {
        underperforming.push({
          product_id: product.id,
          product_name: product.name,
          views,
          sales,
          conversion_rate: Math.round(conversionRate * 100) / 100,
          price: parseFloat(product.price) || 0,
        });
      }
    }

    // Sort by views descending (products with most views but no sales first)
    return underperforming.sort((a, b) => b.views - a.views).slice(0, 10);
  } catch (error) {
    console.error("Error calculating underperforming products:", error);
    return [];
  }
}

interface SubscriberMetrics {
  totalSubscribers: number;
  activeSubscribers: number;
  churnedSubscribers: number;
  churnRate: number;
  subscriberRevenue: number;
  nonSubscriberRevenue: number;
  subscriberRevenuePercent: number;
  mrr: number; // Monthly recurring revenue
}

async function calculateSubscriberMetrics(
  supabase: any,
  orders: OrderWithItems[]
): Promise<SubscriberMetrics> {
  try {
    // Get subscription data
    const { data: subscriptions } = await supabase
      .from("subscriptions")
      .select("user_id, status, price, cancelled_at, created_at");

    if (!subscriptions || subscriptions.length === 0) {
      return {
        totalSubscribers: 0,
        activeSubscribers: 0,
        churnedSubscribers: 0,
        churnRate: 0,
        subscriberRevenue: 0,
        nonSubscriberRevenue: orders.reduce(
          (sum, o) => sum + (o.total || 0),
          0
        ),
        subscriberRevenuePercent: 0,
        mrr: 0,
      };
    }

    const totalSubscribers = subscriptions.length;
    const activeSubscribers = subscriptions.filter(
      (s: { status: string }) => s.status === "active"
    ).length;
    const churnedSubscribers = subscriptions.filter(
      (s: { status: string; cancelled_at: string | null }) =>
        s.status === "cancelled" || s.cancelled_at
    ).length;
    const churnRate =
      totalSubscribers > 0 ? (churnedSubscribers / totalSubscribers) * 100 : 0;

    // Calculate MRR from active subscriptions
    const mrr = subscriptions
      .filter((s: { status: string }) => s.status === "active")
      .reduce((sum: number, s: { price?: number }) => sum + (s.price || 0), 0);

    // Get subscriber user IDs
    const subscriberUserIds = new Set(
      subscriptions.map((s: { user_id: string }) => s.user_id)
    );

    // Calculate revenue split
    let subscriberRevenue = 0;
    let nonSubscriberRevenue = 0;

    for (const order of orders) {
      if (order.customer_id && subscriberUserIds.has(order.customer_id)) {
        subscriberRevenue += order.total || 0;
      } else {
        nonSubscriberRevenue += order.total || 0;
      }
    }

    const totalRevenue = subscriberRevenue + nonSubscriberRevenue;
    const subscriberRevenuePercent =
      totalRevenue > 0 ? (subscriberRevenue / totalRevenue) * 100 : 0;

    return {
      totalSubscribers,
      activeSubscribers,
      churnedSubscribers,
      churnRate: Math.round(churnRate * 10) / 10,
      subscriberRevenue: Math.round(subscriberRevenue * 100) / 100,
      nonSubscriberRevenue: Math.round(nonSubscriberRevenue * 100) / 100,
      subscriberRevenuePercent: Math.round(subscriberRevenuePercent * 10) / 10,
      mrr: Math.round(mrr * 100) / 100,
    };
  } catch (error) {
    console.error("Error calculating subscriber metrics:", error);
    return {
      totalSubscribers: 0,
      activeSubscribers: 0,
      churnedSubscribers: 0,
      churnRate: 0,
      subscriberRevenue: 0,
      nonSubscriberRevenue: 0,
      subscriberRevenuePercent: 0,
      mrr: 0,
    };
  }
}
