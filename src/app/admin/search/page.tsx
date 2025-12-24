"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Search,
  TrendingUp,
  AlertTriangle,
  MousePointerClick,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

interface SearchStats {
  totalSearches: number;
  zeroResultSearches: number;
  totalClicks: number;
  clickThroughRate: number;
  zeroResultRate: number;
}

interface PopularSearch {
  query: string;
  count: number;
}

interface ZeroResultSearch {
  query: string;
  count: number;
  lastSearched: string;
}

export default function SearchAnalyticsPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<SearchStats | null>(null);
  const [popularSearches, setPopularSearches] = useState<PopularSearch[]>([]);
  const [zeroResultSearches, setZeroResultSearches] = useState<
    ZeroResultSearch[]
  >([]);
  const [timeRange, setTimeRange] = useState(30);

  useEffect(() => {
    async function checkAdminAndFetch() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();
        setIsAdmin(authData.isAdmin);

        if (authData.isAdmin) {
          await fetchAnalytics();
        }
      } catch {
        setIsAdmin(false);
      }
      setLoading(false);
    }
    checkAdminAndFetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function fetchAnalytics() {
    try {
      const res = await fetch(`/api/admin/search/analytics?days=${timeRange}`);
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setPopularSearches(data.popularSearches || []);
        setZeroResultSearches(data.zeroResultSearches || []);
      }
    } catch (error) {
      console.error("Error fetching analytics:", error);
    }
  }

  useEffect(() => {
    if (isAdmin) {
      fetchAnalytics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeRange, isAdmin]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />

      <main className="ml-64 p-8">
        <div className="flex items-center gap-4 mb-8">
          <Link href="/admin">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="font-heading text-3xl font-bold text-[#070707]">
              Search Analytics
            </h1>
            <p className="text-gray-600">
              Monitor search performance and user behavior
            </p>
          </div>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(parseInt(e.target.value))}
            className="px-4 py-2 border rounded-lg"
          >
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <Search className="w-5 h-5 text-blue-600" />
              </div>
              <span className="text-gray-600">Total Searches</span>
            </div>
            <p className="text-3xl font-bold text-[#070707]">
              {stats?.totalSearches.toLocaleString() || 0}
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <MousePointerClick className="w-5 h-5 text-green-600" />
              </div>
              <span className="text-gray-600">Click-Through Rate</span>
            </div>
            <p className="text-3xl font-bold text-[#070707]">
              {stats?.clickThroughRate || 0}%
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              </div>
              <span className="text-gray-600">Zero-Result Rate</span>
            </div>
            <p className="text-3xl font-bold text-[#070707]">
              {stats?.zeroResultRate || 0}%
            </p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-purple-600" />
              </div>
              <span className="text-gray-600">Total Clicks</span>
            </div>
            <p className="text-3xl font-bold text-[#070707]">
              {stats?.totalClicks.toLocaleString() || 0}
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Popular Searches */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-[#CB0000]" />
              <h2 className="font-heading font-bold text-lg">
                Popular Searches
              </h2>
            </div>
            {popularSearches.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No search data yet
              </p>
            ) : (
              <div className="space-y-3">
                {popularSearches.map((search, idx) => (
                  <div
                    key={search.query}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    <span className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs font-bold text-gray-600">
                      {idx + 1}
                    </span>
                    <span className="flex-1 font-medium">{search.query}</span>
                    <span className="text-sm text-gray-500">
                      {search.count} searches
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Zero-Result Searches */}
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h2 className="font-heading font-bold text-lg">
                Zero-Result Searches
              </h2>
            </div>
            <p className="text-sm text-gray-500 mb-4">
              Consider adding products or synonyms for these terms
            </p>
            {zeroResultSearches.length === 0 ? (
              <p className="text-gray-500 text-center py-8">
                No zero-result searches 🎉
              </p>
            ) : (
              <div className="space-y-3">
                {zeroResultSearches.map((search) => (
                  <div
                    key={search.query}
                    className="flex items-center gap-3 p-3 bg-amber-50 rounded-lg border border-amber-100"
                  >
                    <span className="flex-1 font-medium text-amber-800">
                      {search.query}
                    </span>
                    <span className="text-sm text-amber-600">
                      {search.count}x
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
