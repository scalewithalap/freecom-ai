"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Users,
  DollarSign,
  TrendingUp,
  MousePointerClick,
  Loader2,
  AlertCircle,
  Check,
  X,
  ExternalLink,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Affiliate {
  id: string;
  name: string;
  email: string;
  referral_code: string;
  commission_rate: string;
  status: string;
  total_earnings: string;
  total_clicks: number;
  total_conversions: number;
  created_at: string;
}

interface ProgramStats {
  affiliates: {
    pending: number;
    approved: number;
    rejected: number;
    suspended: number;
    total: number;
  };
  earnings: {
    total: number;
    pendingPayouts: number;
    paidOut: number;
    monthlyCommissions: number;
  };
  performance: {
    totalClicks: number;
    totalConversions: number;
    conversionRate: string | number;
  };
}

export default function AdminAffiliatesPage() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [affiliates, setAffiliates] = useState<Affiliate[]>([]);
  const [stats, setStats] = useState<ProgramStats | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = async () => {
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

      // Fetch stats
      const statsRes = await fetch("/api/admin/affiliates/stats");
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData);
      }

      // Fetch affiliates
      const affiliatesUrl = new URL(
        "/api/admin/affiliates",
        window.location.origin
      );
      if (statusFilter !== "all") {
        affiliatesUrl.searchParams.set("status", statusFilter);
      }

      const affiliatesRes = await fetch(affiliatesUrl);
      if (affiliatesRes.ok) {
        const affiliatesData = await affiliatesRes.json();
        setAffiliates(affiliatesData.affiliates || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

  const handleStatusChange = async (affiliateId: string, newStatus: string) => {
    setActionLoading(affiliateId);
    try {
      const res = await fetch(`/api/admin/affiliates/${affiliateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        fetchData();
      }
    } catch (error) {
      console.error("Error updating status:", error);
    } finally {
      setActionLoading(null);
    }
  };

  const filteredAffiliates = affiliates.filter((a) =>
    searchQuery
      ? a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.referral_code.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin" />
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
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8">
        <AdminHeader
          title="Affiliates"
          subtitle="Manage your affiliate program"
        />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <Users className="w-8 h-8 p-1.5 bg-blue-100 text-blue-600 rounded-lg" />
              <span className="text-sm text-gray-500">Total Affiliates</span>
            </div>
            <p className="font-heading text-2xl font-bold">
              {stats?.affiliates.total || 0}
            </p>
            <p className="text-sm text-gray-500">
              {stats?.affiliates.pending || 0} pending
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <DollarSign className="w-8 h-8 p-1.5 bg-green-100 text-green-600 rounded-lg" />
              <span className="text-sm text-gray-500">Total Earnings</span>
            </div>
            <p className="font-heading text-2xl font-bold">
              ${stats?.earnings.total.toFixed(2) || "0.00"}
            </p>
            <p className="text-sm text-gray-500">
              ${stats?.earnings.pendingPayouts.toFixed(2) || "0.00"} pending
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <MousePointerClick className="w-8 h-8 p-1.5 bg-purple-100 text-purple-600 rounded-lg" />
              <span className="text-sm text-gray-500">Total Clicks</span>
            </div>
            <p className="font-heading text-2xl font-bold">
              {stats?.performance.totalClicks || 0}
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-3">
              <TrendingUp className="w-8 h-8 p-1.5 bg-orange-100 text-orange-600 rounded-lg" />
              <span className="text-sm text-gray-500">Conversions</span>
            </div>
            <p className="font-heading text-2xl font-bold">
              {stats?.performance.totalConversions || 0}
            </p>
            <p className="text-sm text-gray-500">
              {stats?.performance.conversionRate || 0}% rate
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-4 mb-6 shadow-sm border border-gray-100">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name, email, or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="suspended">Suspended</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Affiliates Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Affiliate</TableHead>
                <TableHead>Referral Code</TableHead>
                <TableHead>Commission</TableHead>
                <TableHead>Earnings</TableHead>
                <TableHead>Clicks</TableHead>
                <TableHead>Conversions</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAffiliates.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="text-center py-12 text-gray-500"
                  >
                    No affiliates found
                  </TableCell>
                </TableRow>
              ) : (
                filteredAffiliates.map((affiliate) => (
                  <TableRow key={affiliate.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{affiliate.name}</p>
                        <p className="text-sm text-gray-500">
                          {affiliate.email}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono">
                      {affiliate.referral_code}
                    </TableCell>
                    <TableCell>{affiliate.commission_rate}%</TableCell>
                    <TableCell className="font-semibold text-green-600">
                      ${parseFloat(affiliate.total_earnings || "0").toFixed(2)}
                    </TableCell>
                    <TableCell>{affiliate.total_clicks || 0}</TableCell>
                    <TableCell>{affiliate.total_conversions || 0}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          affiliate.status === "approved"
                            ? "default"
                            : affiliate.status === "pending"
                              ? "secondary"
                              : "destructive"
                        }
                        className={
                          affiliate.status === "approved"
                            ? "bg-green-100 text-green-700"
                            : affiliate.status === "pending"
                              ? "bg-yellow-100 text-yellow-700"
                              : ""
                        }
                      >
                        {affiliate.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {affiliate.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-green-600 hover:bg-green-50"
                              disabled={actionLoading === affiliate.id}
                              onClick={() =>
                                handleStatusChange(affiliate.id, "approved")
                              }
                            >
                              {actionLoading === affiliate.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Check className="w-4 h-4" />
                              )}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-red-600 hover:bg-red-50"
                              disabled={actionLoading === affiliate.id}
                              onClick={() =>
                                handleStatusChange(affiliate.id, "rejected")
                              }
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                        <Link href={`/admin/affiliates/${affiliate.id}`}>
                          <Button size="sm" variant="ghost">
                            <ExternalLink className="w-4 h-4" />
                          </Button>
                        </Link>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
}
