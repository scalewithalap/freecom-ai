"use client";

import { useMemo } from "react";
import { Zap, TrendingUp, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { PremiumTooltip } from "@/components/ui/tooltip";

interface CreditMeterProps {
  totalAvailable: number;
  subscriptionCredits: number;
  subscriptionRemaining: number;
  topupCredits: number;
  currentTier: string;
  daysRemaining?: number | null;
  variant?: "compact" | "full";
  showTopupButton?: boolean;
  onTopupClick?: () => void;
}

export function CreditMeter({
  totalAvailable,
  subscriptionCredits,
  subscriptionRemaining,
  topupCredits,
  currentTier,
  daysRemaining,
  variant = "compact",
  showTopupButton = true,
  onTopupClick,
}: CreditMeterProps) {
  // Calculate usage percentage for subscription credits
  const usagePercent = useMemo(() => {
    if (subscriptionCredits === 0) return 0;
    return Math.round((subscriptionRemaining / subscriptionCredits) * 100);
  }, [subscriptionCredits, subscriptionRemaining]);

  // Determine color based on remaining credits
  const statusColor = useMemo(() => {
    if (usagePercent > 50) return "text-green-600";
    if (usagePercent > 20) return "text-amber-600";
    return "text-red-600";
  }, [usagePercent]);

  const progressColor = useMemo(() => {
    if (usagePercent > 50) return "bg-green-500";
    if (usagePercent > 20) return "bg-amber-500";
    return "bg-red-500";
  }, [usagePercent]);

  // Tier display config
  const tierConfig = {
    free: { label: "Free", color: "text-gray-600", bg: "bg-gray-100" },
    starter: { label: "Starter", color: "text-blue-600", bg: "bg-blue-100" },
    pro: { label: "Pro", color: "text-purple-600", bg: "bg-purple-100" },
    elite: { label: "Elite", color: "text-amber-600", bg: "bg-amber-100" },
  };

  const tier =
    tierConfig[currentTier as keyof typeof tierConfig] || tierConfig.free;

  if (variant === "compact") {
    return (
      <PremiumTooltip
        title="AI Credits"
        description={`${subscriptionRemaining} subscription + ${topupCredits} top-up credits available`}
        side="bottom"
      >
        <button
          onClick={onTopupClick}
          className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-purple-50 to-blue-50 rounded-full border border-purple-100 hover:border-purple-200 transition-colors"
        >
          <Zap className="w-4 h-4 text-purple-600" />
          <span className={`font-bold ${statusColor}`}>{totalAvailable}</span>
          <span className="text-xs text-gray-500">credits</span>
        </button>
      </PremiumTooltip>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 ${tier.bg} rounded-xl flex items-center justify-center`}
          >
            <Sparkles className={`w-5 h-5 ${tier.color}`} />
          </div>
          <div>
            <h3 className="font-bold text-gray-900">AI Credits</h3>
            <p className={`text-sm ${tier.color} font-medium`}>
              {tier.label} Plan
            </p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-gray-900">{totalAvailable}</p>
          <p className="text-sm text-gray-500">available</p>
        </div>
      </div>

      {/* Progress Bar */}
      {subscriptionCredits > 0 && (
        <div className="mb-4">
          <div className="flex items-center justify-between text-sm mb-2">
            <span className="text-gray-600">Monthly Credits</span>
            <span className={statusColor}>
              {subscriptionRemaining}/{subscriptionCredits}
            </span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <motion.div
              className={`h-full ${progressColor} rounded-full`}
              initial={{ width: 0 }}
              animate={{ width: `${usagePercent}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </div>
      )}

      {/* Credit Breakdown */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-blue-600" />
            <span className="text-xs text-gray-500">Subscription</span>
          </div>
          <p className="font-bold text-gray-900">{subscriptionRemaining}</p>
        </div>
        <div className="bg-gray-50 rounded-xl p-3">
          <div className="flex items-center gap-2 mb-1">
            <Zap className="w-4 h-4 text-purple-600" />
            <span className="text-xs text-gray-500">Top-up</span>
          </div>
          <p className="font-bold text-gray-900">{topupCredits}</p>
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between">
        {daysRemaining !== null && daysRemaining !== undefined && (
          <p className="text-sm text-gray-500">
            Resets in <span className="font-medium">{daysRemaining} days</span>
          </p>
        )}
        {showTopupButton && onTopupClick && (
          <button
            onClick={onTopupClick}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-sm font-medium rounded-xl hover:from-purple-700 hover:to-blue-700 transition-colors"
          >
            <Zap className="w-4 h-4" />
            Get More Credits
          </button>
        )}
      </div>
    </div>
  );
}
