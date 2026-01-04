"use client";

import { useState, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  DollarSign,
  MousePointerClick,
  TrendingUp,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  AlertCircle,
  ArrowRight,
  Clock,
  Wallet,
  Share2,
  ArrowUpRight,
  Sparkles,
  Target,
  Zap,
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

interface ProgramSettings {
  commission_rate: number;
  cookie_duration_days: number;
  min_payout_threshold: number;
}

// Mini Bar Chart Component for Earnings Visualization
function MiniEarningsChart({ earnings }: { earnings: number }) {
  const maxHeight = 40;
  // Use static values instead of random to avoid impure function calls during render
  const bars = [
    { height: 0.45, opacity: 0.3 },
    { height: 0.55, opacity: 0.4 },
    { height: 0.7, opacity: 0.5 },
    { height: 0.85, opacity: 0.6 },
    { height: earnings > 0 ? 1 : 0.2, opacity: 1 },
  ];

  return (
    <div className="flex items-end gap-1 h-10">
      {bars.map((bar, idx) => (
        <motion.div
          key={idx}
          initial={{ height: 0 }}
          animate={{ height: bar.height * maxHeight }}
          transition={{ delay: idx * 0.1, duration: 0.5 }}
          className="w-2 rounded-t-sm"
          style={{
            background: `linear-gradient(to top, rgba(203, 0, 0, ${bar.opacity}), rgba(105, 0, 255, ${bar.opacity}))`,
          }}
        />
      ))}
    </div>
  );
}

// Animated Progress Ring
function ProgressRing({
  progress,
  size = 60,
}: {
  progress: number;
  size?: number;
}) {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        className="text-gray-200"
        strokeWidth={strokeWidth}
        stroke="currentColor"
        fill="transparent"
        r={radius}
        cx={size / 2}
        cy={size / 2}
      />
      <motion.circle
        className="text-[#CB0000]"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        stroke="currentColor"
        fill="transparent"
        r={radius}
        cx={size / 2}
        cy={size / 2}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset }}
        transition={{ duration: 1, ease: "easeOut" }}
        style={{
          strokeDasharray: circumference,
        }}
      />
    </svg>
  );
}

export default function AffiliateDashboard() {
  const { user, isLoaded } = useUser();
  const [affiliate, setAffiliate] = useState<Affiliate | null>(null);
  const [stats, setStats] = useState<AffiliateStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [programSettings, setProgramSettings] = useState<ProgramSettings>({
    commission_rate: 10,
    cookie_duration_days: 30,
    min_payout_threshold: 50,
  });
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  useEffect(() => {
    if (!isLoaded) return;

    const fetchAffiliateData = async () => {
      try {
        try {
          const settingsRes = await fetch("/api/affiliate/settings");
          if (settingsRes.ok) {
            const settingsData = await settingsRes.json();
            setProgramSettings(settingsData);
          }
        } catch {
          // Use defaults
        }

        const affiliateRes = await fetch("/api/affiliate");
        const affiliateData = await affiliateRes.json();

        if (!affiliateData.isAffiliate) {
          setAffiliate(null);
          setLoading(false);
          return;
        }

        setAffiliate(affiliateData.affiliate);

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

  // Loading State
  if (loading || !isLoaded) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-6xl mx-auto px-4 py-16 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, scale: 0.9 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              className="glass-content-card p-12 max-w-md mx-auto"
            >
              <div className="relative w-16 h-16 mx-auto mb-4">
                <Loader2 className="w-16 h-16 text-[#CB0000] animate-spin" />
                <div className="absolute inset-0 rounded-full bg-linear-to-r from-[#CB0000]/20 to-purple-600/20 blur-xl" />
              </div>
              <p className="text-[#1a1a1a]/60 font-medium">
                Loading your dashboard...
              </p>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Not Logged In
  if (!user) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              className="glass-content-card p-12"
            >
              <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
                <AlertCircle className="w-10 h-10 text-[#CB0000]" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-[#070707] mb-3">
                Sign in required
              </h1>
              <p className="text-[#1a1a1a]/60 mb-8">
                Please sign in to access your affiliate dashboard.
              </p>
              <Link href="/login">
                <Button className="bg-linear-to-r from-[#CB0000] to-purple-600 hover:opacity-90 text-white font-bold rounded-full px-8 shadow-lg">
                  Sign In <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Not an Affiliate - Premium Join Page
  if (!affiliate) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative overflow-hidden">
          <HeroOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 py-16">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.6 }}
              className="text-center mb-12"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-linear-to-r from-[#CB0000]/10 to-purple-600/10 rounded-full text-sm font-medium text-[#CB0000] mb-6">
                <Sparkles className="w-4 h-4" />
                Start Earning Today
              </div>
              <h1 className="font-heading text-4xl md:text-5xl font-bold text-[#070707] mb-4">
                Join Our{" "}
                <span className="bg-linear-to-r from-[#CB0000] to-purple-600 bg-clip-text text-transparent">
                  Affiliate Program
                </span>
              </h1>
              <p className="text-lg text-[#1a1a1a]/60 max-w-2xl mx-auto">
                Earn {programSettings.commission_rate}% commission on every sale
                you refer. Share your unique link and start building passive
                income.
              </p>
            </motion.div>

            {/* Feature Cards */}
            <div className="grid md:grid-cols-3 gap-6 mb-12">
              {[
                {
                  icon: DollarSign,
                  title: `${programSettings.commission_rate}% Commission`,
                  desc: "Industry-leading rates on every sale",
                  color: "from-green-500/20 to-emerald-500/20",
                  iconColor: "text-green-600",
                },
                {
                  icon: Clock,
                  title: `${programSettings.cookie_duration_days}-Day Cookie`,
                  desc: "Extended attribution window",
                  color: "from-blue-500/20 to-cyan-500/20",
                  iconColor: "text-blue-600",
                },
                {
                  icon: Wallet,
                  title: `$${programSettings.min_payout_threshold} Minimum`,
                  desc: "Low payout threshold",
                  color: "from-purple-500/20 to-pink-500/20",
                  iconColor: "text-purple-600",
                },
              ].map((feature, idx) => (
                <motion.div
                  key={idx}
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  transition={{ delay: idx * 0.1, duration: 0.5 }}
                  className="relative group"
                >
                  <div
                    className="absolute inset-0 bg-linear-to-r opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl blur-xl"
                    style={{
                      background: `linear-gradient(135deg, var(--tw-gradient-stops))`,
                    }}
                  />
                  <div className="relative bg-white/80 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/60 hover:border-[#CB0000]/30 transition-all duration-300 hover:-translate-y-1">
                    <div
                      className={`w-14 h-14 rounded-xl bg-linear-to-br ${feature.color} flex items-center justify-center mb-4`}
                    >
                      <feature.icon
                        className={`w-7 h-7 ${feature.iconColor}`}
                      />
                    </div>
                    <h3 className="font-heading font-bold text-lg text-[#070707] mb-2">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-[#1a1a1a]/60">{feature.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* CTA */}
            <motion.div
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ delay: 0.4 }}
              className="text-center"
            >
              <Link href="/affiliate/apply">
                <Button
                  size="lg"
                  className="bg-linear-to-r from-[#CB0000] to-purple-600 hover:opacity-90 text-white font-bold rounded-full px-10 py-6 text-lg shadow-2xl shadow-[#CB0000]/25"
                >
                  Apply Now <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <p className="text-sm text-gray-500 mt-4">
                Takes less than 2 minutes to apply
              </p>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Pending/Rejected Status
  if (affiliate.status !== "approved") {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              className="glass-content-card p-10"
            >
              {affiliate.status === "pending" ? (
                <>
                  <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center mx-auto mb-6">
                    <Clock className="w-10 h-10 text-yellow-600" />
                  </div>
                  <h1 className="font-heading text-2xl font-bold text-[#070707] mb-3">
                    Application Under Review
                  </h1>
                  <p className="text-[#1a1a1a]/60 mb-6">
                    Your affiliate application is being reviewed. We'll notify
                    you once it's approved!
                  </p>
                  <Badge className="bg-yellow-100 text-yellow-700 border-yellow-300">
                    Pending Approval
                  </Badge>
                </>
              ) : (
                <>
                  <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-red-500/20 to-rose-500/20 flex items-center justify-center mx-auto mb-6">
                    <AlertCircle className="w-10 h-10 text-red-600" />
                  </div>
                  <h1 className="font-heading text-2xl font-bold text-[#070707] mb-3">
                    Application{" "}
                    {affiliate.status === "rejected"
                      ? "Not Approved"
                      : "Suspended"}
                  </h1>
                  <p className="text-[#1a1a1a]/60 mb-4">
                    {affiliate.status === "rejected"
                      ? "Unfortunately, your application was not approved at this time."
                      : "Your affiliate account has been suspended."}
                  </p>
                  <p className="text-sm text-gray-500">
                    Contact support if you have questions.
                  </p>
                </>
              )}
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // APPROVED AFFILIATE DASHBOARD - Premium Design
  const canRequestPayout =
    parseFloat(affiliate.pending_balance || "0") >=
    parseFloat(affiliate.min_payout_threshold || "50");

  const payoutProgress =
    (parseFloat(affiliate.pending_balance || "0") /
      parseFloat(affiliate.min_payout_threshold || "50")) *
    100;

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Premium Header */}
          <motion.div
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 mb-8"
          >
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                  Affiliate Dashboard
                </h1>
                <Badge className="bg-linear-to-r from-[#CB0000]/10 to-purple-600/10 text-[#CB0000] border-[#CB0000]/30">
                  <Sparkles className="w-3 h-3 mr-1" />
                  Active
                </Badge>
              </div>
              <p className="text-[#1a1a1a]/60">
                Welcome back,{" "}
                <span className="font-medium text-[#070707]">
                  {affiliate.name}
                </span>
                !
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Badge
                variant="outline"
                className="text-green-600 border-green-300 bg-green-50 px-4 py-2"
              >
                <TrendingUp className="w-4 h-4 mr-1.5" />
                {stats?.overview.commissionRate || affiliate.commission_rate}%
                Commission
              </Badge>
            </div>
          </motion.div>

          {/* Premium Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
            {[
              {
                icon: DollarSign,
                label: "Total Earnings",
                value: `$${stats?.overview.totalEarnings.toFixed(2) || "0.00"}`,
                color: "from-green-500 to-emerald-600",
                bgColor: "from-green-500/10 to-emerald-500/10",
                trend: stats?.period.earnings
                  ? `+$${stats.period.earnings.toFixed(2)} this month`
                  : null,
              },
              {
                icon: Wallet,
                label: "Pending Balance",
                value: `$${stats?.overview.pendingBalance.toFixed(2) || "0.00"}`,
                color: "from-blue-500 to-cyan-600",
                bgColor: "from-blue-500/10 to-cyan-500/10",
                showProgress: true,
              },
              {
                icon: MousePointerClick,
                label: "Total Clicks",
                value: stats?.overview.totalClicks?.toString() || "0",
                color: "from-purple-500 to-pink-600",
                bgColor: "from-purple-500/10 to-pink-500/10",
                trend: stats?.period.clicks
                  ? `+${stats.period.clicks} this month`
                  : null,
              },
              {
                icon: Target,
                label: "Conversion Rate",
                value: `${stats?.overview.conversionRate || 0}%`,
                color: "from-orange-500 to-amber-600",
                bgColor: "from-orange-500/10 to-amber-500/10",
                trend: stats?.period.conversions
                  ? `${stats.period.conversions} conversions`
                  : null,
              },
            ].map((stat, idx) => (
              <motion.div
                key={idx}
                initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                transition={{ delay: idx * 0.1 }}
                className="relative group"
              >
                <div className="absolute inset-0 bg-linear-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl blur-xl" />
                <div className="relative bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/60 hover:border-gray-300/60 transition-all duration-300 hover:-translate-y-0.5 shadow-sm hover:shadow-md">
                  <div className="flex items-start justify-between mb-4">
                    <div
                      className={`w-12 h-12 rounded-xl bg-linear-to-br ${stat.bgColor} flex items-center justify-center`}
                    >
                      <stat.icon
                        className={`w-6 h-6 bg-linear-to-r ${stat.color} bg-clip-text text-[#CB0000]`}
                      />
                    </div>
                    {stat.showProgress && (
                      <ProgressRing
                        progress={Math.min(payoutProgress, 100)}
                        size={48}
                      />
                    )}
                    {!stat.showProgress && idx === 0 && (
                      <MiniEarningsChart
                        earnings={stats?.overview.totalEarnings || 0}
                      />
                    )}
                  </div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="font-heading text-2xl font-bold text-[#070707]">
                    {stat.value}
                  </p>
                  {stat.trend && (
                    <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                      <ArrowUpRight className="w-3 h-3" />
                      {stat.trend}
                    </p>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Left Column - Referral & Payouts */}
            <div className="space-y-6">
              {/* Referral Link Card */}
              <motion.div
                initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                transition={{ delay: 0.3 }}
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/60 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                    <Share2 className="w-5 h-5 text-[#CB0000]" />
                  </div>
                  <div>
                    <h2 className="font-heading font-bold text-lg text-[#070707]">
                      Your Referral Link
                    </h2>
                    <p className="text-xs text-gray-500">
                      Share to earn commissions
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 mb-4">
                  <Input
                    value={stats?.referralLink || ""}
                    readOnly
                    className="font-mono text-sm bg-gray-50/80 border-gray-200"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={copyReferralLink}
                    className={`shrink-0 transition-all ${copied ? "bg-green-50 border-green-300" : ""}`}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-green-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </Button>
                </div>
                <div className="p-3 bg-linear-to-r from-[#CB0000]/5 to-purple-600/5 rounded-xl border border-[#CB0000]/10">
                  <p className="text-sm text-gray-600">
                    Your code:{" "}
                    <span className="font-mono font-bold text-[#CB0000]">
                      {stats?.referralCode || affiliate.referral_code}
                    </span>
                  </p>
                </div>
              </motion.div>

              {/* Payout Card */}
              <motion.div
                initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                transition={{ delay: 0.4 }}
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/60 shadow-sm"
              >
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-linear-to-br from-green-500/10 to-emerald-500/10 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <h2 className="font-heading font-bold text-lg text-[#070707]">
                      Request Payout
                    </h2>
                    <p className="text-xs text-gray-500">
                      Min ${affiliate.min_payout_threshold} required
                    </p>
                  </div>
                </div>
                <div className="mb-5">
                  <p className="text-sm text-gray-500 mb-1">
                    Available Balance
                  </p>
                  <p className="font-heading text-3xl font-bold bg-linear-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
                    ${stats?.overview.pendingBalance.toFixed(2) || "0.00"}
                  </p>
                </div>
                {!canRequestPayout && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Progress to payout</span>
                      <span>{Math.min(payoutProgress, 100).toFixed(0)}%</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(payoutProgress, 100)}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="h-full bg-linear-to-r from-green-500 to-emerald-500 rounded-full"
                      />
                    </div>
                  </div>
                )}
                <Dialog
                  open={payoutDialogOpen}
                  onOpenChange={setPayoutDialogOpen}
                >
                  <DialogTrigger asChild>
                    <Button
                      className={`w-full font-bold rounded-xl ${
                        canRequestPayout
                          ? "bg-linear-to-r from-[#CB0000] to-purple-600 hover:opacity-90 shadow-lg"
                          : "bg-gray-100 text-gray-400"
                      }`}
                      disabled={!canRequestPayout}
                    >
                      {canRequestPayout ? (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          Request Payout
                        </>
                      ) : (
                        `Need $${(parseFloat(affiliate.min_payout_threshold) - (stats?.overview.pendingBalance || 0)).toFixed(2)} more`
                      )}
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Confirm Payout Request</DialogTitle>
                      <DialogDescription>
                        You're requesting a payout of{" "}
                        <span className="font-bold text-green-600">
                          ${stats?.overview.pendingBalance.toFixed(2)}
                        </span>{" "}
                        to {affiliate.payout_email}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="py-4 border-y">
                      <p className="text-sm text-gray-600">
                        Payouts are processed within 3-5 business days via{" "}
                        {affiliate.payout_method || "PayPal"}.
                      </p>
                    </div>
                    <DialogFooter className="gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setPayoutDialogOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button
                        className="bg-linear-to-r from-[#CB0000] to-purple-600"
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
              </motion.div>

              {/* Quick Stats */}
              <motion.div
                initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                transition={{ delay: 0.5 }}
                className="bg-white/90 backdrop-blur-sm rounded-2xl p-6 border border-gray-200/60 shadow-sm"
              >
                <h2 className="font-heading font-bold text-lg text-[#070707] mb-4 flex items-center gap-2">
                  <Clock className="w-5 h-5 text-gray-400" />
                  Last 30 Days
                </h2>
                <div className="space-y-4">
                  {[
                    {
                      label: "Clicks",
                      value: stats?.period.clicks || 0,
                      icon: MousePointerClick,
                    },
                    {
                      label: "Conversions",
                      value: stats?.period.conversions || 0,
                      icon: Target,
                    },
                    {
                      label: "Earnings",
                      value: `$${stats?.period.earnings.toFixed(2) || "0.00"}`,
                      icon: DollarSign,
                      highlight: true,
                    },
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 rounded-xl bg-gray-50/50 hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-600">{item.label}</span>
                      </div>
                      <span
                        className={`font-bold ${item.highlight ? "text-green-600" : "text-[#070707]"}`}
                      >
                        {item.value}
                      </span>
                    </div>
                  ))}
                </div>
              </motion.div>
            </div>

            {/* Right Column - Commissions Table */}
            <motion.div
              initial={shouldAnimate ? { opacity: 0, x: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
              transition={{ delay: 0.4 }}
              className="lg:col-span-2 bg-white/90 backdrop-blur-sm rounded-2xl border border-gray-200/60 shadow-sm overflow-hidden"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[#CB0000]" />
                  </div>
                  <div>
                    <h2 className="font-heading font-bold text-lg text-[#070707]">
                      Recent Commissions
                    </h2>
                    <p className="text-xs text-gray-500">
                      Your latest earnings
                    </p>
                  </div>
                </div>
              </div>
              <div className="p-6">
                {stats?.recentCommissions &&
                stats.recentCommissions.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-gray-100">
                          <TableHead className="text-gray-500 font-medium">
                            Order
                          </TableHead>
                          <TableHead className="text-gray-500 font-medium">
                            Total
                          </TableHead>
                          <TableHead className="text-gray-500 font-medium">
                            Commission
                          </TableHead>
                          <TableHead className="text-gray-500 font-medium">
                            Source
                          </TableHead>
                          <TableHead className="text-gray-500 font-medium">
                            Status
                          </TableHead>
                          <TableHead className="text-gray-500 font-medium">
                            Date
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.recentCommissions.map((commission, idx) => (
                          <motion.tr
                            key={commission.id}
                            initial={
                              shouldAnimate ? { opacity: 0, x: -10 } : undefined
                            }
                            animate={
                              shouldAnimate ? { opacity: 1, x: 0 } : undefined
                            }
                            transition={{ delay: idx * 0.05 }}
                            className="border-gray-50 hover:bg-gray-50/50 transition-colors"
                          >
                            <TableCell className="font-mono text-sm text-gray-600">
                              {commission.orders?.order_id?.slice(0, 8) || "—"}
                              ...
                            </TableCell>
                            <TableCell className="font-medium">
                              ${parseFloat(commission.order_total).toFixed(2)}
                            </TableCell>
                            <TableCell className="font-bold text-green-600">
                              +$
                              {parseFloat(commission.commission_amount).toFixed(
                                2
                              )}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className="text-xs bg-gray-50"
                              >
                                {commission.attribution_source ===
                                "referral_link" ? (
                                  <>
                                    <ExternalLink className="w-3 h-3 mr-1" />
                                    Link
                                  </>
                                ) : (
                                  <>
                                    <Tag className="w-3 h-3 mr-1" />
                                    Coupon
                                  </>
                                )}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  commission.status === "paid"
                                    ? "bg-green-100 text-green-700 border-green-200"
                                    : commission.status === "approved"
                                      ? "bg-blue-100 text-blue-700 border-blue-200"
                                      : commission.status === "reversed"
                                        ? "bg-red-100 text-red-700 border-red-200"
                                        : "bg-yellow-100 text-yellow-700 border-yellow-200"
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
                          </motion.tr>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-gray-100 to-gray-50 flex items-center justify-center mx-auto mb-4">
                      <ExternalLink className="w-10 h-10 text-gray-300" />
                    </div>
                    <h3 className="font-heading font-bold text-lg text-[#070707] mb-2">
                      No commissions yet
                    </h3>
                    <p className="text-gray-500 mb-6">
                      Share your referral link to start earning!
                    </p>
                    <Button
                      variant="outline"
                      onClick={copyReferralLink}
                      className="rounded-full"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copy Referral Link
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

// Add missing Tag import usage
function Tag({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}
