"use client";

import Link from "next/link";
import { Zap, ArrowRight, Crown } from "lucide-react";
import { motion } from "framer-motion";

interface UpgradePromptProps {
  currentTier: string;
  creditsRemaining: number;
  variant?: "inline" | "card" | "banner";
  feature?: string;
  onUpgradeClick?: () => void;
}

const TIER_UPGRADES = {
  free: {
    nextTier: "starter",
    nextTierLabel: "Starter",
    credits: 250,
    price: 25,
    message: "Unlock all AI features with 250 monthly credits.",
  },
  starter: {
    nextTier: "pro",
    nextTierLabel: "Pro",
    credits: 550,
    price: 50,
    message: "Get 2.2x more credits than Starter: 550 monthly credits.",
  },
  pro: {
    nextTier: "elite",
    nextTierLabel: "Elite",
    credits: 2500,
    price: 200,
    message: "Get 4.5x more credits than Pro: 2500 monthly credits.",
  },
  elite: null,
};

export function UpgradePrompt({
  currentTier,
  creditsRemaining,
  variant = "inline",
  feature,
  onUpgradeClick,
}: UpgradePromptProps) {
  const upgrade = TIER_UPGRADES[currentTier as keyof typeof TIER_UPGRADES];

  // No upgrade available for elite tier
  if (!upgrade) return null;

  // Only show if credits are low or user is on free tier
  if (currentTier !== "free" && creditsRemaining > 10) return null;

  if (variant === "inline") {
    return (
      <div className="flex items-center gap-2 text-sm">
        <Zap className="w-4 h-4 text-amber-500" />
        <span className="text-gray-600">
          {creditsRemaining === 0
            ? "Out of credits!"
            : `Only ${creditsRemaining} credits left.`}
        </span>
        <Link
          href="/pricing"
          className="text-purple-600 hover:text-purple-600 font-medium flex items-center gap-1"
        >
          Upgrade to {upgrade.nextTierLabel}
          <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    );
  }

  if (variant === "banner") {
    return (
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-linear-to-r from-us-primary to-purple-600 text-white px-4 py-3 rounded-xl flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <p className="font-semibold text-lg text-white">
              {creditsRemaining === 0
                ? "You're out of credits!"
                : `Only ${creditsRemaining} credits remaining`}
            </p>
            <p className="text-md font-medium text-white/90">
              {upgrade.message}
            </p>
          </div>
        </div>
        <Link
          href="/pricing"
          onClick={onUpgradeClick}
          className="px-4 py-2 bg-white text-us-primary hover:text-purple-600 font-bold rounded-xl transition-colors flex items-center gap-2"
        >
          Upgrade Now
          <ArrowRight className="w-4 h-4" />
        </Link>
      </motion.div>
    );
  }

  // Card variant
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm"
    >
      <div className="flex items-start gap-4">
        <div className="w-12 h-12 bg-linear-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center shrink-0">
          <Crown className="w-6 h-6 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-bold text-gray-900 mb-1">
            {currentTier === "free"
              ? "Unlock AI Features"
              : "Need More Credits?"}
          </h3>
          <p className="text-sm text-gray-600 mb-4">{upgrade.message}</p>

          <div className="flex items-center gap-3 mb-4">
            <div className="bg-gray-50 rounded-xl px-4 py-2">
              <p className="text-2xl font-bold text-gray-900">
                {upgrade.credits}
              </p>
              <p className="text-xs text-gray-500">credits/month</p>
            </div>
            <div className="bg-gray-50 rounded-xl px-4 py-2">
              <p className="text-2xl font-bold text-gray-900">
                ${upgrade.price}
              </p>
              <p className="text-xs text-gray-500">/month</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/pricing"
              onClick={onUpgradeClick}
              className="px-4 py-2 bg-linear-to-r from-purple-600 to-blue-600 text-white font-medium rounded-xl hover:from-purple-600 hover:to-blue-700 transition-colors flex items-center gap-2"
            >
              Upgrade to {upgrade.nextTierLabel}
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/pricing"
              className="px-4 py-2 text-gray-600 hover:text-gray-900 font-medium"
            >
              Compare Plans
            </Link>
          </div>
        </div>
      </div>

      {feature && (
        <p className="text-xs text-gray-500 mt-4 pt-4 border-t border-gray-100">
          You need credits to use {feature}.
        </p>
      )}
    </motion.div>
  );
}
