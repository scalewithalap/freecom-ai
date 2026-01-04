"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Loader2,
  AlertCircle,
  CheckCircle,
  XCircle,
  TrendingUp,
  UserPlus,
  Send,
  MousePointerClick,
  Eye,
  BarChart3,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

interface Subscriber {
  id: string;
  email: string;
  first_name: string | null;
  source: string;
  status: string;
  subscribed_at: string;
  tags: string[];
}

interface Stats {
  totalSubscribers: number;
  activeSubscribers: number;
  unsubscribed: number;
  emailsSent: number;
  emailsOpened: number;
  openRate: string;
}

interface Analytics {
  subscriberStats: {
    total: number;
    active: number;
    unsubscribed: number;
    bounced: number;
    bySource: {
      popup: number;
      footer: number;
      checkout: number;
      signup: number;
    };
  };
  emailStats: {
    sent: number;
    opened: number;
    clicked: number;
    bounced: number;
    unsubscribed: number;
    openRate: string;
    clickRate: string;
    bounceRate: string;
  };
  performanceByType: Array<{
    type: string;
    sent: number;
    opened: number;
    clicked: number;
    openRate: string;
    clickRate: string;
  }>;
  abandonedCartStats: {
    total: number;
    recovered: number;
    pending: number;
    recoveryRate: string;
  };
}

export default function AdminEmailPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [activeTab, setActiveTab] = useState<"subscribers" | "analytics">(
    "analytics"
  );

  useEffect(() => {
    async function checkAdminAndFetch() {
      try {
        const res = await fetch("/api/admin/email/subscribers");
        if (res.ok) {
          const data = await res.json();
          setSubscribers(data.subscribers || []);
          setStats(data.stats);
          setIsAdmin(true);
        } else if (res.status === 403) {
          setIsAdmin(false);
        }

        // Fetch analytics
        const analyticsRes = await fetch("/api/admin/email/analytics");
        if (analyticsRes.ok) {
          const analyticsData = await analyticsRes.json();
          setAnalytics(analyticsData);
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }

    checkAdminAndFetch();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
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
            <Button className="bg-[#CB0000] hover:bg-purple-600 text-white">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatEmailType = (type: string) => {
    return type
      .split("_")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content flex-1 p-8">
        <AdminHeader
          title="Email Marketing"
          subtitle="Manage subscribers, campaigns, and analytics"
          actions={
            <div className="flex gap-2">
              <Button
                variant={activeTab === "analytics" ? "default" : "outline"}
                onClick={() => setActiveTab("analytics")}
                className={activeTab === "analytics" ? "bg-[#CB0000]" : ""}
              >
                <BarChart3 className="w-4 h-4 mr-2" />
                Analytics
              </Button>
              <Button
                variant={activeTab === "subscribers" ? "default" : "outline"}
                onClick={() => setActiveTab("subscribers")}
                className={activeTab === "subscribers" ? "bg-[#CB0000]" : ""}
              >
                <Users className="w-4 h-4 mr-2" />
                Subscribers
              </Button>
            </div>
          }
        />

        {activeTab === "analytics" && analytics && (
          <>
            {/* Main Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Total Subscribers</p>
                    <p className="font-heading text-2xl font-bold text-[#070707]">
                      {analytics.subscriberStats.total}
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      {analytics.subscriberStats.active} active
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
                    <p className="text-sm text-gray-500">Emails Sent</p>
                    <p className="font-heading text-2xl font-bold text-[#070707]">
                      {analytics.emailStats.sent}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {analytics.emailStats.bounceRate}% bounced
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
                    <Send className="w-6 h-6 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Open Rate</p>
                    <p className="font-heading text-2xl font-bold text-green-600">
                      {analytics.emailStats.openRate}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {analytics.emailStats.opened} opens
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                    <Eye className="w-6 h-6 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">Click Rate</p>
                    <p className="font-heading text-2xl font-bold text-orange-600">
                      {analytics.emailStats.clickRate}%
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      {analytics.emailStats.clicked} clicks
                    </p>
                  </div>
                  <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                    <MousePointerClick className="w-6 h-6 text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            {/* Secondary Stats */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* Subscriber Sources */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="font-heading text-lg font-bold text-[#070707]">
                    Subscriber Sources
                  </h2>
                </div>
                <div className="p-6">
                  <div className="space-y-4">
                    {Object.entries(analytics.subscriberStats.bySource).map(
                      ([source, count]) => (
                        <div
                          key={source}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-3 h-3 rounded-full ${
                                source === "popup"
                                  ? "bg-red-500"
                                  : source === "footer"
                                    ? "bg-blue-500"
                                    : source === "checkout"
                                      ? "bg-green-500"
                                      : "bg-purple-500"
                              }`}
                            />
                            <span className="text-gray-600 capitalize">
                              {source}
                            </span>
                          </div>
                          <span className="font-semibold">{count}</span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>

              {/* Abandoned Cart Recovery */}
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-100">
                  <h2 className="font-heading text-lg font-bold text-[#070707]">
                    Abandoned Cart Recovery
                  </h2>
                </div>
                <div className="p-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-gray-50 rounded-lg p-4 text-center">
                      <p className="text-2xl font-bold text-[#070707]">
                        {analytics.abandonedCartStats.total}
                      </p>
                      <p className="text-sm text-gray-500">Total Carts</p>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4 text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {analytics.abandonedCartStats.recoveryRate}%
                      </p>
                      <p className="text-sm text-gray-500">Recovery Rate</p>
                    </div>
                    <div className="bg-blue-50 rounded-lg p-4 text-center">
                      <p className="text-2xl font-bold text-blue-600">
                        {analytics.abandonedCartStats.recovered}
                      </p>
                      <p className="text-sm text-gray-500">Recovered</p>
                    </div>
                    <div className="bg-yellow-50 rounded-lg p-4 text-center">
                      <p className="text-2xl font-bold text-yellow-600">
                        {analytics.abandonedCartStats.pending}
                      </p>
                      <p className="text-sm text-gray-500">Pending</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Email Performance by Type */}
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="font-heading text-lg font-bold text-[#070707]">
                  Email Performance by Type
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Type
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Sent
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Opened
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Clicked
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Open Rate
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Click Rate
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {analytics.performanceByType.map((item) => (
                      <tr key={item.type} className="hover:bg-gray-50">
                        <td className="py-4 px-6 font-medium">
                          {formatEmailType(item.type)}
                        </td>
                        <td className="py-4 px-6">{item.sent}</td>
                        <td className="py-4 px-6">{item.opened}</td>
                        <td className="py-4 px-6">{item.clicked}</td>
                        <td className="py-4 px-6">
                          <span className="text-green-600 font-medium">
                            {item.openRate}%
                          </span>
                        </td>
                        <td className="py-4 px-6">
                          <span className="text-blue-600 font-medium">
                            {item.clickRate}%
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === "subscribers" && (
          <>
            {/* Stats Cards */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Total Subscribers</p>
                      <p className="font-heading text-2xl font-bold text-[#070707]">
                        {stats.totalSubscribers}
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
                      <p className="text-sm text-gray-500">Active</p>
                      <p className="font-heading text-2xl font-bold text-green-600">
                        {stats.activeSubscribers}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                      <UserPlus className="w-6 h-6 text-green-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Emails Sent</p>
                      <p className="font-heading text-2xl font-bold text-[#070707]">
                        {stats.emailsSent}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-50 rounded-xl flex items-center justify-center">
                      <Send className="w-6 h-6 text-purple-600" />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">Open Rate</p>
                      <p className="font-heading text-2xl font-bold text-[#070707]">
                        {stats.openRate}%
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-orange-50 rounded-xl flex items-center justify-center">
                      <TrendingUp className="w-6 h-6 text-orange-600" />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Subscribers Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="font-heading text-lg font-bold text-[#070707]">
                  Subscribers
                </h2>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Email
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Name
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Source
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Status
                      </th>
                      <th className="text-left py-3 px-6 text-sm font-semibold text-gray-600">
                        Subscribed
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {subscribers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-8 text-center text-gray-500"
                        >
                          No subscribers yet. They will appear here once people
                          sign up.
                        </td>
                      </tr>
                    ) : (
                      subscribers.map((subscriber) => (
                        <tr key={subscriber.id} className="hover:bg-gray-50">
                          <td className="py-4 px-6 text-sm text-gray-900">
                            {subscriber.email}
                          </td>
                          <td className="py-4 px-6 text-sm text-gray-600">
                            {subscriber.first_name || "—"}
                          </td>
                          <td className="py-4 px-6">
                            <span className="inline-flex px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                              {subscriber.source}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            {subscriber.status === "active" ? (
                              <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-700">
                                <CheckCircle className="w-3 h-3" />
                                Active
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full bg-red-100 text-red-700">
                                <XCircle className="w-3 h-3" />
                                Unsubscribed
                              </span>
                            )}
                          </td>
                          <td className="py-4 px-6 text-sm text-gray-600">
                            {formatDate(subscriber.subscribed_at)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* Setup Instructions */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-xl p-6">
          <h3 className="font-semibold text-yellow-800 mb-2">
            ⚠️ Setup Required
          </h3>
          <p className="text-sm text-yellow-700 mb-4">
            To enable all email features, complete these steps:
          </p>
          <ol className="text-sm text-yellow-700 space-y-2 list-decimal list-inside">
            <li>
              Add environment variables:{" "}
              <code className="bg-yellow-100 px-1 rounded">RESEND_API_KEY</code>
              , <code className="bg-yellow-100 px-1 rounded">CRON_SECRET</code>
            </li>
            <li>
              Run{" "}
              <code className="bg-yellow-100 px-1 rounded">
                supabase/email_schema.sql
              </code>{" "}
              in Supabase
            </li>
            <li>
              Set up Vercel Cron jobs for{" "}
              <code className="bg-yellow-100 px-1 rounded">
                /api/cron/abandoned-cart
              </code>{" "}
              and{" "}
              <code className="bg-yellow-100 px-1 rounded">
                /api/cron/email-sequences
              </code>
            </li>
            <li>
              Add Resend webhook URL:{" "}
              <code className="bg-yellow-100 px-1 rounded">
                https://yourdomain.com/api/webhooks/resend
              </code>
            </li>
          </ol>
        </div>
      </main>
    </div>
  );
}
