"use client";

import { useState, useEffect } from "react";
import {
  Users,
  Copy,
  Check,
  Gift,
  TrendingUp,
  Clock,
  DollarSign,
  Share2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useDateTime } from "@/hooks/useDateTime";
import { siteConfig } from "@/lib/site-config";

interface Referral {
  id: string;
  referee_email: string;
  status: "pending" | "signed_up" | "purchased" | "rewarded";
  referee_discount_percent: number;
  referrer_reward_amount: number;
  created_at: string;
  converted_at: string | null;
}

interface ReferralStats {
  totalReferrals: number;
  pendingReferrals: number;
  convertedReferrals: number;
  totalEarnings: number;
}

export function ReferralsTab() {
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [referralLink, setReferralLink] = useState<string | null>(null);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [stats, setStats] = useState<ReferralStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rewardAmount, setRewardAmount] = useState(5);
  const [discountPercent, setDiscountPercent] = useState(10);

  // Date formatting hook
  const { formatDate } = useDateTime();

  useEffect(() => {
    fetchReferrals();
  }, []);

  const fetchReferrals = async () => {
    try {
      const res = await fetch("/api/referrals");
      if (res.ok) {
        const data = await res.json();
        setReferralCode(data.referralCode);
        setReferralLink(data.referralLink);
        setReferrals(data.referrals || []);
        setStats(data.stats);
        setRewardAmount(data.rewardAmount || 5);
        setDiscountPercent(data.discountPercent || 10);
      }
    } catch (error) {
      console.error("Failed to fetch referrals:", error);
    } finally {
      setLoading(false);
    }
  };

  const createReferralCode = async () => {
    setCreating(true);
    try {
      const res = await fetch("/api/referrals", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setReferralCode(data.referralCode);
        setReferralLink(data.referralLink);
        toast.success("Referral code created!");
      }
    } catch (error) {
      console.error("Failed to create referral code:", error);
      toast.error("Failed to create referral code");
    } finally {
      setCreating(false);
    }
  };

  const copyToClipboard = async () => {
    if (!referralLink) return;

    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
      toast.error("Failed to copy!");
    }
  };

  const shareLink = async () => {
    if (!referralLink) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Get ${discountPercent}% off at ${siteConfig.name}`,
          text: `Use my referral link to get ${discountPercent}% off your first purchase!`,
          url: referralLink,
        });
      } catch (error) {
        console.error("Failed to share:", error);
        toast.error("Failed to share!");
      }
    } else {
      copyToClipboard();
    }
  };

  const getStatusBadge = (status: Referral["status"]) => {
    const styles = {
      pending: "bg-yellow-100 text-yellow-700",
      signed_up: "bg-blue-100 text-blue-700",
      purchased: "bg-green-100 text-green-700",
      rewarded: "bg-purple-100 text-purple-600",
    };

    const labels = {
      pending: "Pending",
      signed_up: "Signed Up",
      purchased: "Purchased",
      rewarded: "Rewarded",
    };

    return (
      <span
        className={`px-2 py-0.5 rounded-full text-xs font-medium ${styles[status]}`}
      >
        {labels[status]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="font-heading text-xl font-bold text-us-headline">
          Referral Program
        </h2>
        <p className="text-gray-600">
          Earn ${rewardAmount} for every friend who makes a purchase
        </p>
      </div>

      {/* Referral Link Card */}
      <div className="bg-linear-to-r from-purple-50 via-indigo-50 to-purple-50 rounded-xl p-6 border border-purple-100">
        {referralCode ? (
          <>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-linear-to-br from-purple-600 to-[#9B4DFF] flex items-center justify-center">
                <Gift className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-semibold text-us-headline">
                  Your Referral Link
                </p>
                <p className="text-sm text-gray-500">
                  Share and earn ${rewardAmount} per referral
                </p>
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={referralLink || ""}
                readOnly
                className="flex-1 px-4 py-2.5 bg-white border border-gray-200 rounded-lg text-sm font-mono"
              />
              <Button
                onClick={copyToClipboard}
                variant="outline"
                className="shrink-0"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-green-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </Button>
              <Button
                onClick={shareLink}
                className="bg-purple-600 hover:bg-[#5800DD] shrink-0"
              >
                <Share2 className="w-4 h-4 mr-2" />
                Share
              </Button>
            </div>

            <p className="text-xs text-gray-500 text-center">
              Your friend gets <strong>{discountPercent}% off</strong> their
              first purchase, and you earn <strong>${rewardAmount}</strong>!
            </p>
          </>
        ) : (
          <div className="text-center py-4">
            <Gift className="w-12 h-12 text-purple-600 mx-auto mb-3" />
            <h3 className="font-semibold text-us-headline mb-2">
              Start Earning Today!
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Create your referral link and earn ${rewardAmount} for every
              friend who makes a purchase.
            </p>
            <Button
              onClick={createReferralCode}
              disabled={creating}
              className="bg-purple-600 hover:bg-[#5800DD]"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Gift className="w-4 h-4 mr-2" />
              )}
              Create Referral Link
            </Button>
          </div>
        )}
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Users className="w-4 h-4" />
              Total Referrals
            </div>
            <p className="text-2xl font-bold text-us-headline">
              {stats.totalReferrals}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <Clock className="w-4 h-4" />
              Pending
            </div>
            <p className="text-2xl font-bold text-yellow-600">
              {stats.pendingReferrals}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <TrendingUp className="w-4 h-4" />
              Converted
            </div>
            <p className="text-2xl font-bold text-green-600">
              {stats.convertedReferrals}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex items-center gap-2 text-gray-500 text-sm mb-1">
              <DollarSign className="w-4 h-4" />
              Total Earned
            </div>
            <p className="text-2xl font-bold text-purple-600">
              ${stats.totalEarnings.toFixed(2)}
            </p>
          </div>
        </div>
      )}

      {/* Referrals List */}
      {referrals.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="font-semibold text-us-headline">Your Referrals</h3>
          </div>
          <div className="divide-y divide-gray-100">
            {referrals.map((referral) => (
              <div
                key={referral.id}
                className="px-6 py-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-medium text-us-headline">
                    {referral.referee_email}
                  </p>
                  <p className="text-sm text-gray-500">
                    Invited {formatDate(referral.created_at)}
                    {referral.converted_at && (
                      <> • Converted {formatDate(referral.converted_at)}</>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {getStatusBadge(referral.status)}
                  {referral.status === "rewarded" && (
                    <span className="text-sm font-semibold text-green-600">
                      +${referral.referrer_reward_amount}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {referrals.length === 0 && referralCode && (
        <div className="text-center py-8 bg-gray-50 rounded-xl">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No referrals yet</p>
          <p className="text-sm text-gray-400 mt-1">
            Share your link to start earning!
          </p>
        </div>
      )}
    </div>
  );
}
