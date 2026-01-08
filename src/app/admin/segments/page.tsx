"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Loader2,
  AlertCircle,
  Search,
  RefreshCw,
  Users,
  Crown,
  TrendingUp,
  AlertTriangle,
  Filter,
  Tag,
  X,
  ChevronRight,
  DollarSign,
  Activity,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface CustomerSegment {
  user_id: string;
  customer_email: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  tags: string[];
  segment_tier: string;
  rfm_segment: string;
  recency_score: number;
  frequency_score: number;
  monetary_score: number;
  lifetime_value: number;
  clv_score: number;
  avg_order_value: number;
  total_orders: number;
  days_since_last_purchase: number;
  last_calculated_at: string;
}

interface SegmentStats {
  totalCustomers: number;
  byTier: Record<string, number>;
  avgCLV: number;
  totalLTV: number;
}

const TIER_CONFIG: Record<
  string,
  { name: string; color: string; bgColor: string; icon: React.ReactNode }
> = {
  vip: {
    name: "VIP",
    color: "text-amber-600",
    bgColor: "bg-amber-100",
    icon: <Crown className="w-4 h-4" />,
  },
  champion: {
    name: "Champion",
    color: "text-green-600",
    bgColor: "bg-green-100",
    icon: <TrendingUp className="w-4 h-4" />,
  },
  loyal: {
    name: "Loyal",
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    icon: <Users className="w-4 h-4" />,
  },
  potential: {
    name: "Potential",
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    icon: <TrendingUp className="w-4 h-4" />,
  },
  new: {
    name: "New",
    color: "text-cyan-600",
    bgColor: "bg-cyan-100",
    icon: <Users className="w-4 h-4" />,
  },
  at_risk: {
    name: "At Risk",
    color: "text-orange-600",
    bgColor: "bg-orange-100",
    icon: <AlertTriangle className="w-4 h-4" />,
  },
  dormant: {
    name: "Dormant",
    color: "text-red-600",
    bgColor: "bg-red-100",
    icon: <AlertTriangle className="w-4 h-4" />,
  },
  lost: {
    name: "Lost",
    color: "text-gray-600",
    bgColor: "bg-[#FAFAFA]",
    icon: <AlertTriangle className="w-4 h-4" />,
  },
};

const TAG_COLORS: Record<string, { color: string; bgColor: string }> = {
  vip: { color: "text-amber-700", bgColor: "bg-amber-100" },
  "high-spender": { color: "text-purple-700", bgColor: "bg-purple-100" },
  loyal: { color: "text-blue-700", bgColor: "bg-blue-100" },
  repeat: { color: "text-green-700", bgColor: "bg-green-100" },
  new: { color: "text-cyan-700", bgColor: "bg-cyan-100" },
  "first-time": { color: "text-teal-700", bgColor: "bg-teal-100" },
  "at-risk": { color: "text-orange-700", bgColor: "bg-orange-100" },
  dormant: { color: "text-red-700", bgColor: "bg-red-100" },
  churned: { color: "text-gray-700", bgColor: "bg-gray-100" },
  champion: { color: "text-green-700", bgColor: "bg-green-100" },
  subscriber: { color: "text-indigo-700", bgColor: "bg-indigo-100" },
};

export default function AdminSegmentsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [customers, setCustomers] = useState<CustomerSegment[]>([]);
  const [stats, setStats] = useState<SegmentStats | null>(null);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedTier, setSelectedTier] = useState<string>("all");
  const [selectedTag, setSelectedTag] = useState<string>("");
  const [isRecalculating, setIsRecalculating] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      // Fetch stats
      const statsRes = await fetch(
        "/api/admin/customers/segments?action=stats"
      );
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.stats);
      }

      // Fetch customers with filters
      const params = new URLSearchParams();
      if (selectedTier && selectedTier !== "all")
        params.append("tier", selectedTier);
      if (selectedTag) params.append("tag", selectedTag);
      if (searchTerm) params.append("search", searchTerm);

      const res = await fetch(
        `/api/admin/customers/segments?${params.toString()}`
      );
      if (res.ok) {
        const data = await res.json();
        setCustomers(data.customers || []);
        setAvailableTags(data.availableTags || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    }
  }, [selectedTier, selectedTag, searchTerm]);

  useEffect(() => {
    async function checkAdminAndFetch() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();

        if (!authData.isAdmin) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);
        await fetchData();
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }

    checkAdminAndFetch();
  }, [fetchData]);

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin, selectedTier, selectedTag, searchTerm, fetchData]);

  const handleRecalculate = async () => {
    setIsRecalculating(true);
    try {
      const res = await fetch("/api/admin/customers/segments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "recalculate_all" }),
      });

      if (res.ok) {
        const data = await res.json();
        alert(
          `Recalculation complete! Processed: ${data.processed}, Errors: ${data.errors}`
        );
        await fetchData();
      }
    } catch (error) {
      console.error("Error recalculating:", error);
      alert("Failed to recalculate segments");
    } finally {
      setIsRecalculating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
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
          <Link href="/">
            <Button className="bg-zh-primary hover:bg-purple-600 text-white">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // const getTierLabel = (tier: string) => {
  //   const config = TIER_CONFIG[tier];
  //   return config?.name || tier;
  // };

  const getTagStyle = (tag: string) => {
    return (
      TAG_COLORS[tag] || { color: "text-gray-700", bgColor: "bg-gray-100" }
    );
  };

  const formatCurrency = (value: number) => `$${value.toFixed(2)}`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <AdminSidebar />

      <main className="admin-main-content flex-1 p-8">
        <AdminHeader
          title="Customer Segments"
          subtitle="RFM analysis, CLV tracking, and customer tagging"
          actions={
            <Button
              onClick={handleRecalculate}
              disabled={isRecalculating}
              className="bg-zh-primary hover:bg-[#a00000]"
            >
              {isRecalculating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Recalculate All
            </Button>
          }
        />

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total Customers</p>
                  <p className="font-heading text-2xl font-bold text-zh-headline">
                    {stats.totalCustomers}
                  </p>
                </div>
                <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Total LTV</p>
                  <p className="font-heading text-2xl font-bold text-green-600">
                    {formatCurrency(stats.totalLTV)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                  <DollarSign className="w-6 h-6 text-green-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Avg CLV</p>
                  <p className="font-heading text-2xl font-bold text-purple-600">
                    {formatCurrency(stats.avgCLV)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
                  <TrendingUp className="w-6 h-6 text-purple-600" />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Champions</p>
                  <p className="font-heading text-2xl font-bold text-amber-600">
                    {(stats.byTier.champion || 0) + (stats.byTier.vip || 0)}
                  </p>
                </div>
                <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                  <Crown className="w-6 h-6 text-amber-600" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tier Distribution */}
        {stats && Object.keys(stats.byTier).length > 0 && (
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-8">
            <h2 className="font-heading text-lg font-bold text-zh-headline mb-4">
              Customer Distribution by Tier
            </h2>
            <div className="flex flex-wrap gap-4">
              {Object.entries(stats.byTier).map(([tier, count]) => {
                const config = TIER_CONFIG[tier] || {
                  name: tier,
                  color: "text-gray-600",
                  bgColor: "bg-gray-100",
                };
                const percentage = (
                  (count / stats.totalCustomers) *
                  100
                ).toFixed(1);
                return (
                  <div
                    key={tier}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg ${config.bgColor}`}
                  >
                    <span className={`font-medium ${config.color}`}>
                      {config.name}
                    </span>
                    <span className="text-gray-600 text-sm">
                      {count} ({percentage}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="p-6 border-b border-gray-100">
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  type="text"
                  placeholder="Search by email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-gray-400" />
                <select
                  value={selectedTier}
                  onChange={(e) => setSelectedTier(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="all">All Tiers</option>
                  {Object.entries(TIER_CONFIG).map(([key, config]) => (
                    <option key={key} value={key}>
                      {config.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-gray-400" />
                <select
                  value={selectedTag}
                  onChange={(e) => setSelectedTag(e.target.value)}
                  className="border border-gray-200 rounded-lg px-3 py-2 text-sm"
                >
                  <option value="">All Tags</option>
                  {availableTags.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
              </div>

              {(selectedTier !== "all" || selectedTag || searchTerm) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedTier("all");
                    setSelectedTag("");
                    setSearchTerm("");
                  }}
                >
                  <X className="w-4 h-4 mr-1" />
                  Clear
                </Button>
              )}
            </div>
          </div>

          {/* Customer Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Customer
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Tier
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    RFM
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    LTV
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    CLV
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    Tags
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                    <Activity className="w-4 h-4 inline mr-1" />
                    Activity
                  </th>
                  <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-gray-500">
                      {searchTerm || selectedTier !== "all" || selectedTag
                        ? "No customers found matching your filters."
                        : "No customer segments yet. Click 'Recalculate All' to generate."}
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => {
                    const tierConfig = TIER_CONFIG[customer.segment_tier] || {
                      name: customer.segment_tier,
                      color: "text-gray-600",
                      bgColor: "bg-gray-100",
                    };

                    return (
                      <tr
                        key={customer.user_id}
                        className="hover:bg-gray-50 cursor-pointer"
                        onClick={() =>
                          (window.location.href = `/admin/customers/${customer.user_id}`)
                        }
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            {customer.avatar_url ? (
                              <div className="relative w-10 h-10 rounded-full overflow-hidden">
                                <Image
                                  src={customer.avatar_url}
                                  alt=""
                                  fill
                                  className="object-cover"
                                />
                              </div>
                            ) : (
                              <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                                <span className="text-gray-600 font-semibold">
                                  {(
                                    customer.first_name?.[0] ||
                                    customer.customer_email?.[0] ||
                                    "?"
                                  ).toUpperCase()}
                                </span>
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-gray-900">
                                {customer.first_name || customer.last_name
                                  ? `${customer.first_name || ""} ${customer.last_name || ""}`.trim()
                                  : "—"}
                              </p>
                              <p className="text-sm text-gray-500">
                                {customer.customer_email}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${tierConfig.bgColor} ${tierConfig.color}`}
                          >
                            {tierConfig.name}
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-1">
                            <span className="text-sm font-mono">
                              {customer.recency_score}
                              {customer.frequency_score}
                              {customer.monetary_score}
                            </span>
                            <span className="text-xs text-gray-500 ml-1">
                              ({customer.rfm_segment || "—"})
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm font-medium text-gray-900">
                          {formatCurrency(customer.lifetime_value || 0)}
                        </td>
                        <td className="py-4 px-6 text-sm font-medium text-purple-600">
                          {formatCurrency(customer.clv_score || 0)}
                        </td>
                        <td className="py-4 px-6">
                          <div className="flex flex-wrap gap-1">
                            {(customer.tags || []).slice(0, 3).map((tag) => {
                              const style = getTagStyle(tag);
                              return (
                                <span
                                  key={tag}
                                  className={`inline-flex px-2 py-0.5 text-xs font-medium rounded ${style.bgColor} ${style.color}`}
                                >
                                  {tag}
                                </span>
                              );
                            })}
                            {(customer.tags || []).length > 3 && (
                              <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded bg-gray-100 text-gray-600">
                                +{customer.tags.length - 3}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-sm text-gray-500">
                          <div className="flex flex-col">
                            <span>{customer.total_orders || 0} orders</span>
                            <span className="text-xs">
                              {customer.days_since_last_purchase === 0
                                ? "Today"
                                : customer.days_since_last_purchase === 999
                                  ? "Never"
                                  : `${customer.days_since_last_purchase}d ago`}
                            </span>
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <ChevronRight className="w-5 h-5 text-gray-400" />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
