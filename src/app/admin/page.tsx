"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Loader2,
  Search,
  ArrowUpDown,
  Eye,
  ChevronDown,
  CreditCard,
  Mail,
  ShoppingCart,
  FileText,
  Zap,
  ArrowRight,
  Package,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader, DateRange } from "@/components/admin/AdminHeader";
import { StatCard } from "@/components/admin/StatCard";
import { AdminCard } from "@/components/admin/AdminCard";
import { PremiumTooltip } from "@/components/ui/tooltip";

interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  todayOrders: number;
  todayRevenue: number;
  pendingOrders: number;
  lastMonthRevenue?: number;
  lastMonthOrders?: number;
  lastMonthCustomers?: number;
}

interface ExtendedStats {
  totalAiCreditsUsed: number;
  activeSubscriptions: number;
  totalSubscriptionRevenue: number;
  newsletterSubscribers: number;
  abandonedCarts: number;
  abandonedCartValue: number;
  totalProducts: number;
  totalBundles: number;
  totalBlogs: number;
  totalFaqs: number;
}

interface RecentOrder {
  id: string;
  order_id: string;
  total: string;
  status: string;
  created_at: string;
  customer_email?: string;
  customer_name?: string;
}

export default function AdminDashboard() {
  // Auth is handled by layout.tsx - if we reach here, user is authenticated admin
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [extendedStats, setExtendedStats] = useState<ExtendedStats>({
    totalAiCreditsUsed: 0,
    activeSubscriptions: 0,
    totalSubscriptionRevenue: 0,
    newsletterSubscribers: 0,
    abandonedCarts: 0,
    abandonedCartValue: 0,
    totalProducts: 0,
    totalBundles: 0,
    totalBlogs: 0,
    totalFaqs: 0,
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDateRange, setSelectedDateRange] =
    useState<string>("thismonth");
  const [dateRangeObj, setDateRangeObj] = useState<DateRange | null>(null);
  const [sortField, setSortField] = useState<"date" | "amount" | "status">(
    "date"
  );
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);

  // Fetch stats on mount and when date range changes
  const hasLoadedOnce = useRef(false);

  useEffect(() => {
    async function fetchDashboardData() {
      // Only show full-page loader on initial load
      if (!hasLoadedOnce.current) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      try {
        // Build URL with date range params
        let url = "/api/admin/stats";
        if (dateRangeObj) {
          const params = new URLSearchParams({
            startDate: dateRangeObj.startDate.toISOString(),
            endDate: dateRangeObj.endDate.toISOString(),
          });
          url = `${url}?${params.toString()}`;
        }

        // Fetch core stats and extended data in parallel
        const [
          statsRes,
          subscribersRes,
          cartsRes,
          productsRes,
          bundlesRes,
          blogsRes,
          faqsRes,
          subscriptionsRes,
        ] = await Promise.all([
          fetch(url),
          fetch("/api/admin/email/subscribers").catch(() => null),
          fetch("/api/admin/abandoned-carts").catch(() => null),
          fetch("/api/products").catch(() => null),
          fetch("/api/bundles").catch(() => null),
          fetch("/api/admin/blog").catch(() => null),
          fetch("/api/admin/faqs").catch(() => null),
          fetch("/api/admin/subscriptions/plans").catch(() => null),
        ]);

        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData.stats);
          setRecentOrders(statsData.recentOrders || []);
          hasLoadedOnce.current = true;
        }

        // Parse extended stats
        const extended: Partial<ExtendedStats> = {};

        if (subscribersRes?.ok) {
          const data = await subscribersRes.json();
          extended.newsletterSubscribers =
            data.subscribers?.length || data.total || 0;
        }

        if (cartsRes?.ok) {
          const data = await cartsRes.json();
          extended.abandonedCarts = data.carts?.length || 0;
          extended.abandonedCartValue =
            data.carts?.reduce(
              (sum: number, c: { total_value?: number }) =>
                sum + (c.total_value || 0),
              0
            ) || 0;
        }

        if (productsRes?.ok) {
          const data = await productsRes.json();
          extended.totalProducts = data.total || data.products?.length || 0;
        }

        if (bundlesRes?.ok) {
          const data = await bundlesRes.json();
          extended.totalBundles = data.total || data.bundles?.length || 0;
        }

        if (blogsRes?.ok) {
          const data = await blogsRes.json();
          extended.totalBlogs = data.posts?.length || 0;
        }

        if (faqsRes?.ok) {
          const data = await faqsRes.json();
          extended.totalFaqs = data.faqs?.length || 0;
        }

        if (subscriptionsRes?.ok) {
          const data = await subscriptionsRes.json();
          const plans = data.plans || [];
          extended.activeSubscriptions = plans.filter(
            (p: { is_active?: boolean }) => p.is_active
          ).length;
        }

        setExtendedStats((prev) => ({ ...prev, ...extended }));
      } catch (error) {
        console.error("Error fetching stats:", error);
      }
      setIsLoading(false);
      setIsRefreshing(false);
    }

    fetchDashboardData();
  }, [dateRangeObj]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading Admin Dashboard...</p>
        </div>
      </div>
    );
  }

  // Calculate trends (mock percentages for now)
  const revenueTrend = stats?.lastMonthRevenue
    ? ((stats.totalRevenue - stats.lastMonthRevenue) / stats.lastMonthRevenue) *
      100
    : 4.9;
  const ordersTrend = stats?.lastMonthOrders
    ? ((stats.totalOrders - stats.lastMonthOrders) / stats.lastMonthOrders) *
      100
    : 7.5;
  const customersTrend = stats?.lastMonthCustomers
    ? ((stats.totalCustomers - stats.lastMonthCustomers) /
        stats.lastMonthCustomers) *
      100
    : -6.0;

  // Filter orders by search
  const filteredOrders = recentOrders.filter(
    (order) =>
      order.order_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customer_email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Sort filtered orders
  const sortedOrders = [...filteredOrders].sort((a, b) => {
    let comparison = 0;
    switch (sortField) {
      case "date":
        comparison =
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        break;
      case "amount":
        comparison = parseFloat(a.total) - parseFloat(b.total);
        break;
      case "status":
        comparison = a.status.localeCompare(b.status);
        break;
    }
    return sortDirection === "asc" ? comparison : -comparison;
  });

  const handleSortChange = (field: "date" | "amount" | "status") => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
    setSortDropdownOpen(false);
  };

  const sortOptions = [
    { value: "date" as const, label: "Date" },
    { value: "amount" as const, label: "Amount" },
    { value: "status" as const, label: "Status" },
  ];

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-50 text-green-700 border-green-200";
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "processing":
        return "bg-blue-50 text-blue-700 border-blue-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content p-8 transition-all duration-300">
        {/* Header */}
        <AdminHeader
          title="Dashboard"
          subtitle="Welcome back! Here's what's happening with your store."
          showSearch
          searchPlaceholder="Search orders..."
          searchValue={searchQuery}
          onSearch={setSearchQuery}
          showDateRange
          selectedDateRange={selectedDateRange}
          onDateRangeChange={(range) => {
            setSelectedDateRange(range.value);
            setDateRangeObj(range);
          }}
        />

        {/* Loading overlay for AJAX refresh */}
        {isRefreshing && (
          <div className="fixed top-24 right-8 z-50 flex items-center gap-2 bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-100">
            <Loader2 className="w-4 h-4 text-[#CB0000] animate-spin" />
            <span className="text-sm text-gray-600">Updating...</span>
          </div>
        )}

        {/* Stats Grid */}
        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 transition-opacity duration-200 ${isRefreshing ? "opacity-60" : ""}`}
        >
          <StatCard
            title="Total Revenue"
            value={`$${(stats?.totalRevenue || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}`}
            icon={DollarSign}
            iconBgColor="bg-[#CB0000]/10"
            iconColor="text-[#CB0000]"
            trend={{ value: revenueTrend, isPositive: revenueTrend >= 0 }}
            comparison={{
              label: "Last month",
              value: `$${(stats?.lastMonthRevenue || (stats?.totalRevenue || 0) * 0.95).toLocaleString("en-US", { minimumFractionDigits: 2 })}`,
            }}
            tooltip={{
              title: "Total Revenue",
              description:
                "Gross revenue from all completed orders in the selected period.",
            }}
          />
          <StatCard
            title="Total Sales"
            value={stats?.totalOrders || 0}
            icon={ShoppingBag}
            iconBgColor="bg-[#FAFAFA]"
            iconColor="text-gray-600"
            trend={{ value: ordersTrend, isPositive: ordersTrend >= 0 }}
            comparison={{
              label: "Last month",
              value:
                stats?.lastMonthOrders ||
                Math.floor((stats?.totalOrders || 0) * 0.93),
            }}
            tooltip={{
              title: "Total Sales",
              description:
                "Count of all completed orders in the selected date range.",
            }}
          />
          <StatCard
            title="New Customers"
            value={stats?.totalCustomers || 0}
            icon={Users}
            iconBgColor="bg-gray-100"
            iconColor="text-gray-600"
            trend={{
              value: Math.abs(customersTrend),
              isPositive: customersTrend >= 0,
            }}
            comparison={{
              label: "Last month",
              value:
                stats?.lastMonthCustomers ||
                Math.floor((stats?.totalCustomers || 0) * 1.06),
            }}
            tooltip={{
              title: "New Customers",
              description:
                "Unique customers who placed their first order in this period.",
            }}
          />
          <StatCard
            title="Active Plans"
            value={extendedStats.activeSubscriptions}
            icon={CreditCard}
            iconBgColor="bg-purple-50"
            iconColor="text-purple-600"
            comparison={{
              label: "Subscription tiers",
              value: "Manage",
            }}
            tooltip={{
              title: "Active Subscription Plans",
              description:
                "Number of published subscription plans available to customers.",
            }}
          />
        </div>

        {/* Secondary Stats - Subscriptions, Content */}
        <div
          className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8 transition-opacity duration-200 ${isRefreshing ? "opacity-60" : ""}`}
        >
          {/* Newsletter Subscribers */}
          <AdminCard>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">
                  Newsletter Subscribers
                </p>
                <p className="text-2xl font-bold text-gray-900">
                  {extendedStats.newsletterSubscribers.toLocaleString()}
                </p>
                <Link
                  href="/admin/email"
                  className="text-xs text-[#CB0000] hover:underline flex items-center gap-1 mt-2"
                >
                  Manage <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
              <div className="w-10 h-10 bg-pink-50 rounded-xl flex items-center justify-center">
                <Mail className="w-5 h-5 text-pink-600" />
              </div>
            </div>
          </AdminCard>

          {/* Abandoned Carts */}
          <AdminCard>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Abandoned Carts</p>
                <p className="text-2xl font-bold text-gray-900">
                  {extendedStats.abandonedCarts}
                </p>
                <p className="text-xs text-amber-600 mt-2">
                  ${extendedStats.abandonedCartValue.toFixed(2)} recoverable
                </p>
              </div>
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-amber-600" />
              </div>
            </div>
          </AdminCard>

          {/* Products & Bundles */}
          <AdminCard>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Catalog Items</p>
                <p className="text-2xl font-bold text-gray-900">
                  {extendedStats.totalProducts + extendedStats.totalBundles}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {extendedStats.totalProducts} products ·{" "}
                  {extendedStats.totalBundles} bundles
                </p>
              </div>
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <Package className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </AdminCard>

          {/* Content */}
          <AdminCard>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-gray-500 mb-1">Content Items</p>
                <p className="text-2xl font-bold text-gray-900">
                  {extendedStats.totalBlogs + extendedStats.totalFaqs}
                </p>
                <p className="text-xs text-gray-500 mt-2">
                  {extendedStats.totalBlogs} blogs · {extendedStats.totalFaqs}{" "}
                  FAQs
                </p>
              </div>
              <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </AdminCard>
        </div>
        <AdminCard noPadding>
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center justify-between">
              <h2 className="font-heading font-bold text-lg text-[#070707]">
                Recent Orders
              </h2>
              <div className="flex items-center gap-3">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm w-48 focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20 focus:border-[#CB0000] transition-colors"
                  />
                </div>
                {/* Sort */}
                <div className="relative">
                  <button
                    onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-100 transition-colors"
                  >
                    <ArrowUpDown className="w-4 h-4" />
                    Sort by
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${sortDropdownOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                  {sortDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 bg-white rounded-xl shadow-lg border border-gray-100 py-2 w-36 z-50">
                      {sortOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => handleSortChange(option.value)}
                          className={`w-full px-4 py-2 text-sm text-left flex items-center justify-between hover:bg-gray-50 transition-colors ${
                            sortField === option.value
                              ? "text-[#CB0000] font-medium"
                              : "text-gray-600"
                          }`}
                        >
                          {option.label}
                          {sortField === option.value && (
                            <span className="text-xs text-gray-400">
                              {sortDirection === "asc" ? "↑" : "↓"}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {/* View All */}
                <Link href="/admin/orders">
                  <Button variant="outline" size="sm" className="rounded-xl">
                    View All
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          <div className="p-6">
            {sortedOrders.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                {searchQuery ? "No orders match your search" : "No orders yet"}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-gray-500 text-sm border-b border-gray-100">
                      <th className="pb-4 font-medium"></th>
                      <th className="pb-4 font-medium">Order ID</th>
                      <th className="pb-4 font-medium">Date</th>
                      <th className="pb-4 font-medium">Customer</th>
                      <th className="pb-4 font-medium">Status</th>
                      <th className="pb-4 font-medium">Total</th>
                      <th className="pb-4 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors"
                      >
                        <td className="py-4"></td>
                        <td className="py-4">
                          <span className="font-medium text-gray-900">
                            #{order.order_id}
                          </span>
                        </td>
                        <td className="py-4 text-gray-600">
                          {new Date(order.created_at).toLocaleDateString(
                            "en-US",
                            {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </td>
                        <td className="py-4 text-gray-600">
                          {order.customer_email}
                        </td>
                        <td className="py-4">
                          <span
                            className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusStyles(
                              order.status
                            )}`}
                          >
                            {order.status.charAt(0).toUpperCase() +
                              order.status.slice(1)}
                          </span>
                        </td>
                        <td className="py-4 font-medium text-gray-900">
                          ${parseFloat(order.total).toFixed(2)}
                        </td>
                        <td className="py-4">
                          <PremiumTooltip
                            description="View full order details"
                            side="left"
                            size="lg"
                          >
                            <Link href={`/admin/orders/${order.id}`}>
                              <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                                <Eye className="w-4 h-4" />
                              </button>
                            </Link>
                          </PremiumTooltip>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </AdminCard>

        {/* Quick Actions */}
        <div
          className={`mt-8 transition-opacity duration-200 ${isRefreshing ? "opacity-60" : ""}`}
        >
          <h3 className="font-heading font-bold text-sm text-gray-500 uppercase tracking-wide mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {[
              {
                label: "New Product",
                icon: Package,
                href: "/admin/products/new",
                color: "text-blue-600 bg-blue-50",
              },
              {
                label: "New Bundle",
                icon: Tag,
                href: "/admin/bundles/new",
                color: "text-purple-600 bg-purple-50",
              },
              {
                label: "New Blog",
                icon: FileText,
                href: "/admin/blog/new",
                color: "text-green-600 bg-green-50",
              },
              {
                label: "New Discount",
                icon: Zap,
                href: "/admin/discounts",
                color: "text-amber-600 bg-amber-50",
              },
              {
                label: "Send Email",
                icon: Mail,
                href: "/admin/campaigns",
                color: "text-pink-600 bg-pink-50",
              },
              {
                label: "View Analytics",
                icon: TrendingUp,
                href: "/admin/analytics",
                color: "text-indigo-600 bg-indigo-50",
              },
            ].map((action) => (
              <Link key={action.label} href={action.href}>
                <div className="bg-white rounded-xl border border-gray-100 p-4 hover:shadow-md hover:border-gray-200 transition-all cursor-pointer group">
                  <div
                    className={`w-10 h-10 rounded-xl ${action.color} flex items-center justify-center mb-3`}
                  >
                    <action.icon className="w-5 h-5" />
                  </div>
                  <p className="font-medium text-gray-900 text-sm group-hover:text-[#CB0000] transition-colors">
                    {action.label}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
