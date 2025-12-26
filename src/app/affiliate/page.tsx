"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  DollarSign,
  MousePointerClick,
  Users,
  TrendingUp,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  AlertCircle,
  ArrowRight,
  Clock,
  Wallet,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

interface AffiliateStats {
  overview: {
    totalEarnings: number;
    pendingBalance: number;
    paidOut: number;
    totalClicks: number;
    totalConversions: number;
    conversionRate: string | number;
    commissionRate: number;
  };
  period: {
    days: number;
    clicks: number;
    conversions: number;
    earnings: number;
    pending: number;
  };
  recentCommissions: Array<{
    id: string;
    order_total: string;
    commission_amount: string;
    status: string;
    attribution_source: string;
    created_at: string;
    orders?: { order_id: string };
  }>;
  referralCode: string;
  referralLink: string;
}

interface Affiliate {
  id: string;
  name: string;
  email: string;
  referral_code: string;
  status: string;
  commission_rate: string;
  payout_email: string;
  payout_method: string;
  min_payout_threshold: string;
  pending_balance: string;
}

export default function AffiliateDashboard() {
  const { user, isLoaded } = useUser();
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null);
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;

    const fetchAffiliateData = async () => {
      try {
        // Check if user is an affiliate
        const affiliateRes = await fetch("/api/affiliate");
        const affiliateData = await affiliateRes.json();

        if (!affiliateData.isAffiliate) {
          setAffiliate(null);
          setLoading(false);
          return;
        }

        setAffiliate(affiliateData.affiliate);

        // If approved, fetch stats
        if (affiliateData.affiliate.status === "approved") {
          const statsRes = await fetch("/api/affiliate/stats?period=30");
          if (statsRes.ok) {
            const statsData = await statsRes.json();
            setStats(statsData);
          }
        }
      } catch (error) {
        console.error("Error fetching affiliate data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchAffiliateData();
  }, [isLoaded]);

  const copyReferralLink = () => {
    if (stats?.referralLink) {
      navigator.clipboard.writeText(stats.referralLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRequestPayout = async () => {
    setPayoutLoading(true);
    try {
      const res = await fetch("/api/affiliate/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (res.ok) {
        setPayoutDialogOpen(false);
        // Refresh stats
        const statsRes = await fetch("/api/affiliate/stats?period=30");
        if (statsRes.ok) {
          setStats(await statsRes.json());
        }
      }
    } catch (error) {
      console.error("Payout request failed:", error);
    } finally {
      setPayoutLoading(false);
    }
  };

  if (loading || !isLoaded) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-6xl mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-12 max-w-md mx-auto">
              <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
              <p className="text-[#1a1a1a]/60">
                Loading affiliate dashboard...
              </p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!user) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-12">
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-[#1a1a1a]/30" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-[#070707] mb-2">
                Sign in required
              </h1>
              <p className="text-[#1a1a1a]/60 mb-6">
                Please sign in to access your affiliate dashboard.
              </p>
              <Link href="/login">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-8">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Not an affiliate - show apply page
  if (!affiliate) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-2xl mx-auto px-4 py-16 text-center">
            <div className="bg-white rounded-2xl p-8 shadow-lg">
              <Users className="w-16 h-16 text-[#CB0000] mx-auto mb-4" />
              <h1 className="font-heading text-3xl font-bold mb-4">
                Join Our Affiliate Program
              </h1>
              <p className="text-gray-600 mb-8">
                Earn 10% commission on every sale you refer. Share your unique
                link and start earning today!
              </p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <DollarSign className="w-8 h-8 text-green-600 mx-auto mb-2" />
                  <p className="font-semibold">10% Commission</p>
                  <p className="text-sm text-gray-500">On every sale</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <Clock className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                  <p className="font-semibold">30-Day Cookie</p>
                  <p className="text-sm text-gray-500">Attribution window</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <Wallet className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                  <p className="font-semibold">$50 Minimum</p>
                  <p className="text-sm text-gray-500">Payout threshold</p>
                </div>
              </div>

              <Link href="/affiliate/apply">
                <Button
                  size="lg"
                  className="bg-[#CB0000] hover:bg-[#6900FF] text-white"
                >
                  Apply Now <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Pending or rejected affiliate
  if (affiliate.status !== "approved") {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-lg mx-auto px-4 py-16 text-center">
            <div className="bg-white rounded-2xl p-8 shadow-lg">
              {affiliate.status === "pending" ? (
                <>
                  <Clock className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                  <h1 className="font-heading text-2xl font-bold mb-2">
                    Application Under Review
                  </h1>
                  <p className="text-gray-600 mb-4">
                    Your affiliate application is being reviewed. We'll notify
                    you once it's approved!
                  </p>
                  <Badge variant="outline" className="text-yellow-600">
                    Pending Approval
                  </Badge>
                </>
              ) : (
                <>
                  <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
                  <h1 className="font-heading text-2xl font-bold mb-2">
                    Application{" "}
                    {affiliate.status === "rejected"
                      ? "Not Approved"
                      : "Suspended"}
                  </h1>
                  <p className="text-gray-600 mb-4">
                    {affiliate.status === "rejected"
                      ? "Unfortunately, your application was not approved at this time."
                      : "Your affiliate account has been suspended."}
                  </p>
                  <p className="text-sm text-gray-500">
                    Contact support if you have questions.
                  </p>
                </>
              )}
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Approved affiliate dashboard
  const canRequestPayout =
    parseFloat(affiliate.pending_balance || "0") >=
    parseFloat(affiliate.min_payout_threshold || "50");

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="font-heading text-3xl font-bold text-[#070707]">
                Affiliate Dashboard
              </h1>
              <p className="text-gray-600">Welcome back, {affiliate.name}!</p>
            </div>
            <div className="mt-4 md:mt-0 flex items-center gap-3">
              <Badge
                variant="outline"
                className="text-green-600 border-green-600"
              >
                {stats?.overview.commissionRate || affiliate.commission_rate}%
                Commission
              </Badge>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <DollarSign className="w-10 h-10 p-2 bg-green-100 text-green-600 rounded-lg" />
              </div>
              <p className="text-sm text-gray-500">Total Earnings</p>
              <p className="font-heading text-2xl font-bold">
                ${stats?.overview.totalEarnings.toFixed(2) || "0.00"}
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <Wallet className="w-10 h-10 p-2 bg-blue-100 text-blue-600 rounded-lg" />
              </div>
              <p className="text-sm text-gray-500">Pending Balance</p>
              <p className="font-heading text-2xl font-bold">
                ${stats?.overview.pendingBalance.toFixed(2) || "0.00"}
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <MousePointerClick className="w-10 h-10 p-2 bg-purple-100 text-purple-600 rounded-lg" />
              </div>
              <p className="text-sm text-gray-500">Total Clicks</p>
              <p className="font-heading text-2xl font-bold">
                {stats?.overview.totalClicks || 0}
              </p>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <TrendingUp className="w-10 h-10 p-2 bg-orange-100 text-orange-600 rounded-lg" />
              </div>
              <p className="text-sm text-gray-500">Conversion Rate</p>
              <p className="font-heading text-2xl font-bold">
                {stats?.overview.conversionRate || 0}%
              </p>
            </div>
          </div>

          <div className="grid lg:grid-cols-3 gap-8">
            {/* Left Column - Referral Link & Payouts */}
            <div className="lg:col-span-1 space-y-6">
              {/* Referral Link */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Your Referral Link
                </h2>
                <div className="flex gap-2">
                  <Input
                    value={stats?.referralLink || ""}
                    readOnly
                    className="font-mono text-sm bg-gray-50"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={copyReferralLink}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <p className="text-sm text-gray-500 mt-2">
                  Your code:{" "}
                  <span className="font-mono font-bold">
                    {stats?.referralCode || affiliate.referral_code}
                  </span>
                </p>
              </div>

              {/* Request Payout */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Request Payout
                </h2>
                <div className="mb-4">
                  <p className="text-sm text-gray-500">Available Balance</p>
                  <p className="font-heading text-2xl font-bold text-green-600">
                    ${stats?.overview.pendingBalance.toFixed(2) || "0.00"}
                  </p>
                </div>
                <Dialog
                  open={payoutDialogOpen}
                  onOpenChange={setPayoutDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button
                      className="w-full bg-[#CB0000] hover:bg-[#6900FF] text-white"
                      disabled={!canRequestPayout}
                    >
                      {canRequestPayout
                        ? "Request Payout"
                        : `Min $${affiliate.min_payout_threshold} required`}
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Confirm Payout Request</DialogTitle>
                      <DialogDescription>
                        You're requesting a payout of $
                        {stats?.overview.pendingBalance.toFixed(2)} to{" "}
                        {affiliate.payout_email}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4">
                      <p className="text-sm text-gray-600">
                        Payouts are processed within 3-5 business days.
                      </p>
                    </div>
                    <DialogFooter>
                      <Button
                        variant="outline"
                        onClick={() => setPayoutDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="bg-[#CB0000] hover:bg-[#6900FF] text-white"
                        onClick={handleRequestPayout}
                        disabled={payoutLoading}
                      >
                        {payoutLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Confirm Request"
                        )}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Quick Stats */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h2 className="font-heading font-bold text-lg mb-4">
                  Last 30 Days
                </h2>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Clicks</span>
                    <span className="font-semibold">
                      {stats?.period.clicks || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Conversions</span>
                    <span className="font-semibold">
                      {stats?.period.conversions || 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Earnings</span>
                    <span className="font-semibold text-green-600">
                      ${stats?.period.earnings.toFixed(2) || "0.00"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Recent Commissions */}
            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-sm">
                <div className="p-6 border-b">
                  <h2 className="font-heading font-bold text-lg">
                    Recent Commissions
                  </h2>
                </div>
                <div className="p-6">
                  {stats?.recentCommissions &&
                  stats.recentCommissions.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Order</TableHead>
                          <TableHead>Order Total</TableHead>
                          <TableHead>Commission</TableHead>
                          <TableHead>Source</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.recentCommissions.map((commission) => (
                          <TableRow key={commission.id}>
                            <TableCell className="font-mono text-sm">
                              {commission.orders?.order_id || "—"}
                            </TableCell>
                            <TableCell>
                              ${parseFloat(commission.order_total).toFixed(2)}
                            </TableCell>
                            <TableCell className="font-semibold text-green-600">
                              $
                              {parseFloat(commission.commission_amount).toFixed(
                                2
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className="text-xs">
                                {commission.attribution_source ===
                                "referral_link"
                                  ? "Link"
                                  : "Coupon"}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={
                                  commission.status === "paid"
                                    ? "default"
                                    : commission.status === "approved"
                                      ? "secondary"
                                      : commission.status === "reversed"
                                        ? "destructive"
                                        : "outline"
                                }
                                className={
                                  commission.status === "paid"
                                    ? "bg-green-100 text-green-700"
                                    : commission.status === "approved"
                                      ? "bg-blue-100 text-blue-700"
                                      : ""
                                }
                              >
                                {commission.status}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-gray-500 text-sm">
                              {new Date(
                                commission.created_at
                              ).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-gray-500">
                      <ExternalLink className="w-12 h-12 mx-auto mb-4 text-gray-300" />
                      <p>No commissions yet.</p>
                      <p className="text-sm">
                        Share your referral link to start earning!
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
