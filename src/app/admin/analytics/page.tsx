"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  DollarSign,
  ShoppingBag,
  Users,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import {
  RevenueChart,
  ProductsChart,
  FunnelChart,
  MetricsCards,
  PeriodSelector,
  EmptyAnalyticsState,
  type RevenueDataPoint,
  type ProductPerformance,
  type FunnelStage,
} from "@/components/admin/AnalyticsCharts";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/components/providers/CurrencyProvider";

interface AnalyticsSummary {
  totalRevenue: number;
  totalOrders: number;
  averageOrderValue: number;
  totalCustomers: number;
}

interface CustomerMetrics {
  totalCustomers: number;
  newCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
  averageOrderValue: number;
  customerLifetimeValue: number;
}

interface UnderperformingProduct {
  product_id: string;
  product_name: string;
  views: number;
  sales: number;
  conversion_rate: number;
  price: number;
}

interface AnalyticsData {
  summary: AnalyticsSummary;
  revenueData: RevenueDataPoint[];
  bestSellingProducts: ProductPerformance[];
  funnelData: FunnelStage[];
  customerMetrics: CustomerMetrics;
  underperformingProducts?: UnderperformingProduct[];
  period: string;
}

export default function AnalyticsDashboard() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState("daily");
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [previousData, setPreviousData] = useState<AnalyticsSummary | null>(
    null
  );
  const currency = useCurrency();

  const fetchAnalytics = async (selectedPeriod: string, isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);

      const res = await fetch(`/api/admin/analytics?period=${selectedPeriod}`);
      if (res.ok) {
        const analyticsData: AnalyticsData = await res.json();

        // Store previous summary for comparison
        if (data?.summary) {
          setPreviousData(data.summary);
        }

        setData(analyticsData);
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    async function checkAdminAndFetchData() {
      try {
        // Check admin status
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();

        if (!authData.isAdmin) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);
        // Fetch with initial period value
        const res = await fetch(`/api/admin/analytics?period=daily`);
        if (res.ok) {
          const analyticsData: AnalyticsData = await res.json();
          setData(analyticsData);
        }
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }

      setLoading(false);
    }

    checkAdminAndFetchData();
  }, []);

  const handlePeriodChange = (newPeriod: string) => {
    setPeriod(newPeriod);
    fetchAnalytics(newPeriod);
  };

  const handleRefresh = () => {
    fetchAnalytics(period, true);
  };

  // Summary stat cards with trend indicators
  const summaryCards = [
    {
      title: "Total Revenue",
      value: formatPrice(data?.summary.totalRevenue || 0, currency),
      icon: DollarSign,
      color: "bg-linear-to-br from-green-400 to-green-600",
      trend: previousData
        ? (((data?.summary.totalRevenue || 0) - previousData.totalRevenue) /
            (previousData.totalRevenue || 1)) *
          100
        : null,
    },
    {
      title: "Total Orders",
      value: data?.summary.totalOrders || 0,
      icon: ShoppingBag,
      color: "bg-linear-to-br from-blue-400 to-blue-600",
      trend: previousData
        ? (((data?.summary.totalOrders || 0) - previousData.totalOrders) /
            (previousData.totalOrders || 1)) *
          100
        : null,
    },
    {
      title: "Avg. Order Value",
      value: formatPrice(data?.summary.averageOrderValue || 0, currency),
      icon: TrendingUp,
      color: "bg-linear-to-br from-purple-400 to-purple-600",
      trend: previousData
        ? (((data?.summary.averageOrderValue || 0) -
            previousData.averageOrderValue) /
            (previousData.averageOrderValue || 1)) *
          100
        : null,
    },
    {
      title: "Total Customers",
      value: data?.summary.totalCustomers || 0,
      icon: Users,
      color: "bg-linear-to-br from-orange-400 to-orange-600",
      trend: previousData
        ? (((data?.summary.totalCustomers || 0) - previousData.totalCustomers) /
            (previousData.totalCustomers || 1)) *
          100
        : null,
    },
  ];

  const hasData = (data?.summary.totalOrders || 0) > 0;

  // Cohort State
  const [cohorts, setCohorts] = useState<any[]>([]);
  useEffect(() => {
    fetch("/api/admin/analytics/cohorts")
      .then((r) => r.json())
      .then((d) => setCohorts(d.cohorts || []));
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-us-primary animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-gray-100">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold mb-2">
            Access Denied
          </h1>
          <p className="text-gray-600 mb-6">
            You do not have permission to access the admin dashboard.
          </p>
          <Link href="/">
            <Button className="bg-us-primary hover:bg-purple-600 text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content p-8">
        {/* Header */}
        <AdminHeader
          title="Analytics"
          subtitle="Track your store performance and growth"
          actions={
            <div className="flex items-center gap-4">
              <PeriodSelector value={period} onChange={handlePeriodChange} />
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
                className="gap-2 rounded-xl"
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </div>
          }
        />

        {!hasData ? (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
            <EmptyAnalyticsState />
          </div>
        ) : (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              {summaryCards.map((stat) => (
                <div
                  key={stat.title}
                  className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between mb-4">
                    <div
                      className={`w-12 h-12 ${stat.color} rounded-xl flex items-center justify-center shadow-lg`}
                    >
                      <stat.icon className="w-6 h-6 text-white" />
                    </div>
                    {stat.trend !== null && (
                      <div
                        className={`flex items-center gap-1 text-sm ${
                          stat.trend >= 0 ? "text-green-600" : "text-red-600"
                        }`}
                      >
                        {stat.trend >= 0 ? (
                          <TrendingUp className="w-4 h-4" />
                        ) : (
                          <TrendingDown className="w-4 h-4" />
                        )}
                        <span>{Math.abs(stat.trend).toFixed(1)}%</span>
                      </div>
                    )}
                  </div>
                  <p className="text-gray-500 text-sm mb-1">{stat.title}</p>
                  <p className="font-heading text-2xl font-bold">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Revenue Chart */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-heading font-bold text-xl">
                    Revenue Overview
                  </h2>
                  <p className="text-gray-500 text-sm">
                    {period === "daily"
                      ? "Last 30 days"
                      : period === "weekly"
                        ? "Last 12 weeks"
                        : "Last 12 months"}
                  </p>
                </div>
              </div>
              {data?.revenueData && data.revenueData.length > 0 ? (
                <RevenueChart data={data.revenueData} period={period} />
              ) : (
                <div className="h-[350px] flex items-center justify-center text-gray-400">
                  No revenue data available
                </div>
              )}
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              {/* Best Selling Products */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="mb-6">
                  <h2 className="font-heading font-bold text-xl">
                    Best Selling Products
                  </h2>
                  <p className="text-gray-500 text-sm">
                    Top performing products by quantity sold
                  </p>
                </div>
                {data?.bestSellingProducts &&
                data.bestSellingProducts.length > 0 ? (
                  <>
                    <ProductsChart data={data.bestSellingProducts} />
                    {/* Products Table */}
                    <div className="mt-6 border-t pt-4">
                      <table className="w-full">
                        <thead>
                          <tr className="text-left text-gray-500 text-xs">
                            <th className="pb-2">Product</th>
                            <th className="pb-2 text-right">Sold</th>
                            <th className="pb-2 text-right">Revenue</th>
                          </tr>
                        </thead>
                        <tbody className="text-sm">
                          {data.bestSellingProducts
                            .slice(0, 5)
                            .map((product, index) => (
                              <tr
                                key={product.product_id}
                                className="border-b last:border-0"
                              >
                                <td className="py-2 flex items-center gap-2">
                                  <span className="w-5 h-5 bg-gray-100 rounded text-xs flex items-center justify-center font-medium">
                                    {index + 1}
                                  </span>
                                  <span className="truncate max-w-[180px]">
                                    {product.product_name}
                                  </span>
                                </td>
                                <td className="py-2 text-right font-medium">
                                  {product.quantity}
                                </td>
                                <td className="py-2 text-right text-green-600">
                                  {formatPrice(product.revenue, currency)}
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="h-[350px] flex items-center justify-center text-gray-400">
                    No product data available
                  </div>
                )}
              </div>

              {/* Conversion Funnel */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                <div className="mb-6">
                  <h2 className="font-heading font-bold text-xl">
                    Customer Funnel
                  </h2>
                  <p className="text-gray-500 text-sm">
                    User registration to purchase conversion
                  </p>
                </div>
                {data?.funnelData && data.funnelData.length > 0 ? (
                  <FunnelChart data={data.funnelData} />
                ) : (
                  <div className="h-[200px] flex items-center justify-center text-gray-400">
                    No funnel data available
                  </div>
                )}

                {/* Funnel Insights */}
                {data?.funnelData && data.funnelData.length >= 2 && (
                  <div className="mt-8 p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-medium text-sm mb-2">Quick Insights</h3>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>
                        • User to Customer Rate:{" "}
                        <span className="font-medium text-us-primary">
                          {data.funnelData[0]?.value > 0
                            ? Math.round(
                                (data.funnelData[1].value /
                                  data.funnelData[0].value) *
                                  100
                              )
                            : 0}
                          %
                        </span>
                      </li>
                      {data.funnelData.length >= 3 && (
                        <li>
                          • Orders per Customer:{" "}
                          <span className="font-medium text-purple-600">
                            {data.funnelData[1]?.value > 0
                              ? (
                                  data.funnelData[2].value /
                                  data.funnelData[1].value
                                ).toFixed(1)
                              : 0}
                          </span>
                        </li>
                      )}
                    </ul>
                    <p className="text-xs text-gray-400 mt-3">
                      💡 For visitor & cart tracking, integrate Google Analytics
                      or PostHog
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Customer Acquisition Metrics */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <div className="mb-6">
                <h2 className="font-heading font-bold text-xl">
                  Customer Acquisition
                </h2>
                <p className="text-gray-500 text-sm">
                  Track customer growth and retention metrics
                </p>
              </div>
              {data?.customerMetrics ? (
                <MetricsCards metrics={data.customerMetrics} period={period} />
              ) : (
                <div className="h-[100px] flex items-center justify-center text-gray-400">
                  No customer data available
                </div>
              )}
            </div>

            {/* Underperforming Products - Views but No Sales */}
            {data?.underperformingProducts &&
              data.underperformingProducts.length > 0 && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-8">
                  <div className="mb-6">
                    <h2 className="font-heading font-bold text-xl flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-amber-500" />
                      Products Needing Attention
                    </h2>
                    <p className="text-gray-500 text-sm">
                      Products with views but low/no sales — may indicate copy
                      or pricing issues
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="text-left text-gray-500 text-xs border-b">
                          <th className="pb-3 font-medium">Product</th>
                          <th className="pb-3 font-medium text-right">Views</th>
                          <th className="pb-3 font-medium text-right">Sales</th>
                          <th className="pb-3 font-medium text-right">
                            Conversion
                          </th>
                          <th className="pb-3 font-medium text-right">Price</th>
                          <th className="pb-3 font-medium text-center">
                            Suggested Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="text-sm">
                        {data.underperformingProducts.map((product, index) => (
                          <tr
                            key={product.product_id}
                            className="border-b last:border-0"
                          >
                            <td className="py-3 flex items-center gap-2">
                              <span className="w-5 h-5 bg-amber-100 text-amber-700 rounded text-xs flex items-center justify-center font-medium">
                                {index + 1}
                              </span>
                              <span className="truncate max-w-[200px] font-medium">
                                {product.product_name}
                              </span>
                            </td>
                            <td className="py-3 text-right font-mono">
                              {product.views.toLocaleString()}
                            </td>
                            <td className="py-3 text-right font-mono text-red-600">
                              {product.sales}
                            </td>
                            <td className="py-3 text-right">
                              <span
                                className={`px-2 py-1 rounded-full text-xs font-medium ${
                                  product.conversion_rate === 0
                                    ? "bg-red-100 text-red-700"
                                    : "bg-amber-100 text-amber-700"
                                }`}
                              >
                                {product.conversion_rate.toFixed(1)}%
                              </span>
                            </td>
                            <td className="py-3 text-right font-mono">
                              {formatPrice(product.price, currency)}
                            </td>
                            <td className="py-3 text-center">
                              <span className="text-xs text-gray-600 bg-gray-100 px-2 py-1 rounded">
                                {product.sales === 0
                                  ? "Review pricing"
                                  : "Improve copy"}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="mt-4 p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-sm text-amber-800">
                      💡 <strong>Tip:</strong> Products with high views but zero
                      sales often indicate pricing is too high or the sales copy
                      isn&apos;t compelling enough. Consider A/B testing
                      different price points or rewriting product descriptions.
                    </p>
                  </div>
                </div>
              )}

            {/* Cohort Analysis */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-8 overflow-x-auto">
              <div className="mb-6">
                <h2 className="font-heading font-bold text-xl">
                  Cohort Retention
                </h2>
                <p className="text-gray-500 text-sm">
                  Percentage of customers returning to purchase in subsequent
                  months
                </p>
              </div>
              <table className="w-full min-w-[600px] text-sm">
                <thead>
                  <tr>
                    <th className="text-left font-medium text-gray-500 pb-4">
                      Cohort
                    </th>
                    <th className="text-left font-medium text-gray-500 pb-4">
                      Size
                    </th>
                    {[...Array(6)].map((_, i) => (
                      <th
                        key={i}
                        className="text-center font-medium text-gray-500 pb-4"
                      >
                        M+{i}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {cohorts.slice(0, 8).map((cohort) => (
                    <tr
                      key={cohort.month}
                      className="border-b last:border-0 border-gray-50"
                    >
                      <td className="py-3 font-medium">{cohort.month}</td>
                      <td className="py-3 text-gray-500">{cohort.size}</td>
                      {[...Array(6)].map((_, i) => {
                        const count = cohort.retention[i] || 0;
                        const pct =
                          cohort.size > 0
                            ? Math.round((count / cohort.size) * 100)
                            : 0;
                        const bgIntensity = Math.min(pct, 100) / 100;
                        return (
                          <td key={i} className="py-3 text-center">
                            <div
                              className="mx-auto w-10 h-8 flex items-center justify-center rounded text-xs"
                              style={{
                                backgroundColor: `rgba(203, 0, 0, ${bgIntensity * 0.8})`, // Brand color
                                color: pct > 50 ? "white" : "black",
                              }}
                            >
                              {pct > 0 ? `${pct}%` : "-"}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                  {cohorts.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="text-center py-8 text-gray-400"
                      >
                        No cohort data available yet
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
