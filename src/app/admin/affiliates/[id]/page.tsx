"use client";

import { useState, useEffect, use, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  DollarSign,
  MousePointerClick,
  TrendingUp,
  Loader2,
  AlertCircle,
  Check,
  X,
  Link as LinkIcon,
  Mail,
  Globe,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useDateTime } from "@/hooks/useDateTime";

interface Affiliate {
  id: string;
  name: string;
  email: string;
  referral_code: string;
  commission_rate: string;
  status: string;
  total_earnings: string;
  pending_balance: string;
  paid_out: string;
  total_clicks: number;
  total_conversions: number;
  payout_email: string;
  payout_method: string;
  min_payout_threshold: string;
  website_url: string;
  social_links: Record<string, string>;
  application_note: string;
  created_at: string;
  approved_at: string;
}

interface Commission {
  id: string;
  order_total: string;
  commission_amount: string;
  commission_rate: string;
  attribution_source: string;
  status: string;
  created_at: string;
  orders?: { order_id: string };
}

interface Payout {
  id: string;
  amount: string;
  method: string;
  status: string;
  reference: string;
  created_at: string;
}

export default function AdminAffiliateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [editingRate, setEditingRate] = useState(false);
  const [newRate, setNewRate] = useState("");
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutReference, setPayoutReference] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Date formatting hook
  const { formatDate } = useDateTime();

  const fetchData = useCallback(async () => {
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

      // Fetch affiliate details
      const affiliateRes = await fetch(`/api/admin/affiliates/${id}`);
      if (affiliateRes.ok) {
        const data = await affiliateRes.json();
        setAffiliate(data.affiliate);
        setCommissions(data.recentCommissions || []);
        setNewRate(data.affiliate?.commission_rate || "10");
      }

      // Fetch payouts
      const payoutsRes = await fetch(`/api/admin/affiliates/${id}/payouts`);
      if (payoutsRes.ok) {
        const data = await payoutsRes.json();
        setPayouts(data.payouts || []);
      }
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleStatusChange = async (newStatus: string) => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/affiliates/${id}`, {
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
      setActionLoading(false);
    }
  };

  const handleRateUpdate = async () => {
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/affiliates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commission_rate: parseFloat(newRate) }),
      });

      if (res.ok) {
        setEditingRate(false);
        fetchData();
      }
    } catch (error) {
      console.error("Error updating rate:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreatePayout = async () => {
    if (!payoutAmount) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/admin/affiliates/${id}/payouts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parseFloat(payoutAmount),
          reference: payoutReference,
          status: "completed",
        }),
      });

      if (res.ok) {
        setPayoutDialogOpen(false);
        setPayoutAmount("");
        setPayoutReference("");
        fetchData();
      }
    } catch (error) {
      console.error("Error creating payout:", error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleApproveCommissions = async (commissionIds: string[]) => {
    setActionLoading(true);
    try {
      await fetch(`/api/admin/affiliates/${id}/commissions`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commission_ids: commissionIds,
          action: "approve",
        }),
      });
      fetchData();
    } catch (error) {
      console.error("Error approving commissions:", error);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-us-primary animate-spin" />
      </div>
    );
  }

  if (!isAdmin || !affiliate) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-lg">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold mb-2">
            {!isAdmin ? "Access Denied" : "Affiliate Not Found"}
          </h1>
          <Link href="/admin/affiliates">
            <Button className="mt-6 bg-us-primary hover:bg-purple-600 text-white">
              Back to Affiliates
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const pendingCommissions = commissions.filter((c) => c.status === "pending");

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />

      <main className="admin-main-content p-8">
        {/* Header */}
        <Link
          href="/admin/affiliates"
          className="inline-flex items-center text-gray-600 hover:text-us-primary mb-6"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Affiliates
        </Link>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between mb-8">
          <div>
            <h1 className="font-heading text-3xl font-bold text-us-headline">
              {affiliate.name}
            </h1>
            <div className="flex items-center gap-4 mt-2 text-gray-600">
              <span className="flex items-center gap-1">
                <Mail className="w-4 h-4" />
                {affiliate.email}
              </span>
              <span className="flex items-center gap-1">
                <LinkIcon className="w-4 h-4" />
                <span className="font-mono">{affiliate.referral_code}</span>
              </span>
            </div>
          </div>
          <div className="mt-4 md:mt-0 flex items-center gap-2">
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
            {affiliate.status === "pending" && (
              <>
                <Button
                  size="sm"
                  className="bg-green-600 hover:bg-green-700 text-white"
                  onClick={() => handleStatusChange("approved")}
                  disabled={actionLoading}
                >
                  <Check className="w-4 h-4 mr-1" />
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => handleStatusChange("rejected")}
                  disabled={actionLoading}
                >
                  <X className="w-4 h-4 mr-1" />
                  Reject
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <DollarSign className="w-8 h-8 p-1.5 bg-green-100 text-green-600 rounded-lg mb-3" />
            <p className="text-sm text-gray-500">Total Earnings</p>
            <p className="font-heading text-2xl font-bold">
              ${parseFloat(affiliate.total_earnings || "0").toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <DollarSign className="w-8 h-8 p-1.5 bg-blue-100 text-blue-600 rounded-lg mb-3" />
            <p className="text-sm text-gray-500">Pending Balance</p>
            <p className="font-heading text-2xl font-bold">
              ${parseFloat(affiliate.pending_balance || "0").toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <MousePointerClick className="w-8 h-8 p-1.5 bg-purple-100 text-purple-600 rounded-lg mb-3" />
            <p className="text-sm text-gray-500">Total Clicks</p>
            <p className="font-heading text-2xl font-bold">
              {affiliate.total_clicks || 0}
            </p>
          </div>
          <div className="bg-white rounded-xl p-6 shadow-sm">
            <TrendingUp className="w-8 h-8 p-1.5 bg-orange-100 text-orange-600 rounded-lg mb-3" />
            <p className="text-sm text-gray-500">Conversions</p>
            <p className="font-heading text-2xl font-bold">
              {affiliate.total_conversions || 0}
            </p>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column - Details */}
          <div className="lg:col-span-1 space-y-6">
            {/* Commission Rate */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Commission Rate</h3>
              {editingRate ? (
                <div className="flex gap-2">
                  <Input
                    type="number"
                    value={newRate}
                    onChange={(e) => setNewRate(e.target.value)}
                    min="1"
                    max="100"
                    className="w-24"
                  />
                  <span className="self-center">%</span>
                  <Button
                    size="sm"
                    onClick={handleRateUpdate}
                    disabled={actionLoading}
                  >
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingRate(false)}
                  >
                    Cancel
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-4">
                  <span className="font-heading text-2xl font-bold">
                    {affiliate.commission_rate}%
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditingRate(true)}
                  >
                    Edit
                  </Button>
                </div>
              )}
            </div>

            {/* Affiliate Info */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Profile</h3>
              <div className="space-y-3 text-sm">
                {affiliate.website_url && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-gray-400" />
                    <a
                      href={affiliate.website_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-us-primary hover:underline"
                    >
                      {affiliate.website_url}
                    </a>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>Joined {formatDate(affiliate.created_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span>Payout: {affiliate.payout_email}</span>
                </div>
              </div>
            </div>

            {/* Create Payout */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Process Payout</h3>
              <p className="text-sm text-gray-600 mb-4">
                Available: $
                {parseFloat(affiliate.pending_balance || "0").toFixed(2)}
              </p>
              <Dialog
                open={payoutDialogOpen}
                onOpenChange={setPayoutDialogOpen}
              >
                <DialogTrigger asChild>
                  <Button
                    className="w-full bg-us-primary hover:bg-purple-600 text-white"
                    disabled={parseFloat(affiliate.pending_balance || "0") <= 0}
                  >
                    Create Payout
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Payout</DialogTitle>
                    <DialogDescription>
                      Process a payout for {affiliate.name}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label>Amount ($)</Label>
                      <Input
                        type="number"
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
                        max={parseFloat(affiliate.pending_balance || "0")}
                        placeholder="0.00"
                      />
                    </div>
                    <div>
                      <Label>Reference/Transaction ID</Label>
                      <Input
                        value={payoutReference}
                        onChange={(e) => setPayoutReference(e.target.value)}
                        placeholder="PayPal transaction ID..."
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      onClick={() => setPayoutDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button
                      className="bg-us-primary hover:bg-purple-600 text-white"
                      onClick={handleCreatePayout}
                      disabled={actionLoading || !payoutAmount}
                    >
                      {actionLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Process"
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Right Column - Commissions & Payouts */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pending Commissions */}
            {pendingCommissions.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm">
                <div className="p-6 border-b flex justify-between items-center">
                  <h3 className="font-heading font-bold">
                    Pending Commissions ({pendingCommissions.length})
                  </h3>
                  <Button
                    size="sm"
                    className="bg-green-600 hover:bg-green-700 text-white"
                    onClick={() =>
                      handleApproveCommissions(
                        pendingCommissions.map((c) => c.id)
                      )
                    }
                    disabled={actionLoading}
                  >
                    Approve All
                  </Button>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Commission</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingCommissions.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono text-sm">
                          {c.orders?.order_id || "—"}
                        </TableCell>
                        <TableCell>
                          ${parseFloat(c.order_total).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-green-600 font-semibold">
                          ${parseFloat(c.commission_amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-gray-500 text-sm">
                          {formatDate(c.created_at)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* All Commissions */}
            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-6 border-b">
                <h3 className="font-heading font-bold">Recent Commissions</h3>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Commission</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commissions.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center py-8 text-gray-500"
                      >
                        No commissions yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    commissions.map((c) => (
                      <TableRow key={c.id}>
                        <TableCell className="font-mono text-sm">
                          {c.orders?.order_id || "—"}
                        </TableCell>
                        <TableCell>
                          ${parseFloat(c.order_total).toFixed(2)}
                        </TableCell>
                        <TableCell className="text-green-600 font-semibold">
                          ${parseFloat(c.commission_amount).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="text-xs">
                            {c.attribution_source === "referral_link"
                              ? "Link"
                              : "Coupon"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              c.status === "paid"
                                ? "default"
                                : c.status === "approved"
                                  ? "secondary"
                                  : c.status === "reversed"
                                    ? "destructive"
                                    : "outline"
                            }
                            className={
                              c.status === "paid"
                                ? "bg-green-100 text-green-700"
                                : c.status === "approved"
                                  ? "bg-blue-100 text-blue-700"
                                  : ""
                            }
                          >
                            {c.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-500 text-sm">
                          {formatDate(c.created_at)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Payouts */}
            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-6 border-b">
                <h3 className="font-heading font-bold">Payout History</h3>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="text-center py-8 text-gray-500"
                      >
                        No payouts yet
                      </TableCell>
                    </TableRow>
                  ) : (
                    payouts.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="font-semibold">
                          ${parseFloat(p.amount).toFixed(2)}
                        </TableCell>
                        <TableCell className="capitalize">{p.method}</TableCell>
                        <TableCell className="text-gray-500">
                          {p.reference || "—"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            className={
                              p.status === "completed"
                                ? "bg-green-100 text-green-700"
                                : p.status === "pending"
                                  ? "bg-yellow-100 text-yellow-700"
                                  : ""
                            }
                          >
                            {p.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-gray-500 text-sm">
                          {formatDate(p.created_at)}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
