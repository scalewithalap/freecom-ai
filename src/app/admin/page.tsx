"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import {
  Users,
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Loader2,
  AlertCircle,
  Search,
  ArrowUpDown,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader, DateRange } from "@/components/admin/AdminHeader";
import { StatCard } from "@/components/admin/StatCard";
import { AdminCard } from "@/components/admin/AdminCard";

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

interface RecentOrder {
  id: string;
  order_id: string;
  total: string;
  status: string;
  created_at: string;
  customer_email?: string;
}

export default function AdminDashboard() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [initialLoading, setInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDateRange, setSelectedDateRange] =
    useState<string>("thismonth");
  const [dateRangeObj, setDateRangeObj] = useState<DateRange | null>(null);

  // Check admin status on mount
  useEffect(() => {
    async function checkAdmin() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();
        setIsAdmin(authData.isAdmin);
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }
    }
    checkAdmin();
  }, []);

  // Fetch stats when admin status confirmed or date range changes
  const hasLoadedOnce = useRef(false);

  useEffect(() => {
    if (isAdmin !== true) {
      setInitialLoading(false);
      return;
    }

    async function fetchDashboardData() {
      // Only show full-page loader on initial load
      if (!hasLoadedOnce.current) {
        setInitialLoading(true);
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

        const statsRes = await fetch(url);
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData.stats);
          setRecentOrders(statsData.recentOrders || []);
          hasLoadedOnce.current = true;
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      }
      setInitialLoading(false);
      setIsRefreshing(false);
    }

    fetchDashboardData();
  }, [isAdmin, dateRangeObj]);

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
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
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              Return to Homepage
            </Button>
          </Link>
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

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-50 text-green-700 border-green-200";
      case "pending":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "processing":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "refunded":
        return "bg-red-50 text-red-700 border-red-200";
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
          title="Sales Overview"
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
          />
          <StatCard
            title="Pending Orders"
            value={stats?.pendingOrders || 0}
            icon={TrendingUp}
            iconBgColor="bg-gray-100"
            iconColor="text-gray-600"
            comparison={{
              label: "Needs attention",
              value: "Review soon",
            }}
          />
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
          />
        </div>

        {/* Recent Orders */}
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
                <button className="flex items-center gap-2 px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-100 transition-colors">
                  <ArrowUpDown className="w-4 h-4" />
                  Sort by
                </button>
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
            {filteredOrders.length === 0 ? (
              <p className="text-center text-gray-500 py-8">
                {searchQuery ? "No orders match your search" : "No orders yet"}
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="text-left text-gray-500 text-sm border-b border-gray-100">
                      <th className="pb-4 font-medium">
                        <input
                          type="checkbox"
                          className="rounded border-gray-300"
                        />
                      </th>
                      <th className="pb-4 font-medium">Order ID</th>
                      <th className="pb-4 font-medium">Date</th>
                      <th className="pb-4 font-medium">Customer</th>
                      <th className="pb-4 font-medium">Status</th>
                      <th className="pb-4 font-medium">Total</th>
                      <th className="pb-4 font-medium"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr
                        key={order.id}
                        className="border-b border-gray-50 last:border-0 hover:bg-gray-50/50 transition-colors"
                      >
                        <td className="py-4">
                          <input
                            type="checkbox"
                            className="rounded border-gray-300"
                          />
                        </td>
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
                          {order.customer_email || "Customer"}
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
                          <Link href={`/admin/orders/${order.id}`}>
                            <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                              <Eye className="w-4 h-4" />
                            </button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </AdminCard>
      </main>
    </div>
  );
}
