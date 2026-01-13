"use client";

import { motion } from "motion/react";
import {
  Crown,
  Zap,
  Sparkles,
  Loader2,
  ArrowRight,
  TicketPercent,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LucideIcon } from "lucide-react";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPrice } from "@/lib/currency";

// Tier configuration for visual styling
export const TIER_CONFIG: Record<
  string,
  {
    icon: LucideIcon;
    gradient: string;
    bgLight: string;
    textColor: string;
    borderColor: string;
    shadowColor: string;
    accentColor: string;
  }
> = {
  starter: {
    icon: Zap,
    gradient: "from-us-primary to-orange-500",
    bgLight: "bg-us-primary/5",
    textColor: "text-us-primary",
    borderColor: "border-us-primary/20",
    shadowColor: "shadow-us-primary/10",
    accentColor: "bg-us-primary",
  },
  pro: {
    icon: Sparkles,
    gradient: "from-purple-600 to-pink-500",
    bgLight: "bg-purple-600/5",
    textColor: "text-purple-600",
    borderColor: "border-purple-600/20",
    shadowColor: "shadow-purple-600/10",
    accentColor: "bg-purple-600",
  },
  elite: {
    icon: Crown,
    gradient: "from-amber-500 to-yellow-400",
    bgLight: "bg-amber-500/5",
    textColor: "text-amber-500",
    borderColor: "border-amber-500/20",
    shadowColor: "shadow-amber-500/10",
    accentColor: "bg-amber-500",
  },
};

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  billingInterval: "month" | "year";
  tierSlug?: string;
  monthlyCredits?: number;
  storeDiscountPercent?: number;
  discountPercent?: number;
  isPopular: boolean;
  features: string[];
  paddlePriceId: string | null;
}

export interface PlanFeature {
  icon: LucideIcon;
  label: string;
}

interface PricingCardProps {
  plan: SubscriptionPlan;
  billingCycle: "monthly" | "yearly";
  isCurrentPlan?: boolean;
  isProcessing?: boolean;
  onSubscribe: (plan: SubscriptionPlan) => void;
  variant?: "full" | "compact";
  isMiddleCard?: boolean;
  annualSavings?: number;
  coreFeatures?: PlanFeature[];
  ctaLabel?: string;
  currentPlanCtaLabel?: string;
}

export function PricingCard({
  plan,
  billingCycle,
  isCurrentPlan = false,
  isProcessing = false,
  onSubscribe,
  variant = "full",
  isMiddleCard = false,
  annualSavings = 0,
  coreFeatures,
  ctaLabel = "Get Started",
  currentPlanCtaLabel = "Current Plan",
}: PricingCardProps) {
  const config = TIER_CONFIG[plan.tierSlug || "starter"] || TIER_CONFIG.starter;
  const Icon = config.icon;
  const monthlyPrice =
    billingCycle === "yearly" ? Math.round(plan.price / 12) : plan.price;
  const currency = useCurrency();

  const isHighlighted = plan.isPopular || isMiddleCard;

  return (
    <motion.div
      whileHover={
        !isCurrentPlan ? { y: -8, transition: { duration: 0.3 } } : {}
      }
      className={`relative rounded-3xl overflow-hidden transition-all duration-300 flex flex-col ${
        isHighlighted
          ? `bg-white/80 border-2 ${config.borderColor} shadow-2xl ${config.shadowColor} backdrop-blur-xl`
          : "bg-white/60 border border-gray-200/60 shadow-lg shadow-gray-200/50 backdrop-blur-md hover:border-gray-300 hover:bg-white/80"
      } ${
        variant === "full" && isMiddleCard ? "-mt-8 mb-8 z-10" : ""
      } ${isCurrentPlan ? "ring-2 ring-green-500 ring-offset-2" : ""}`}
    >
      {/* Popular Badge */}
      {plan.isPopular && (
        <div className="absolute top-0 right-0">
          <div
            className={`px-4 py-1.5 bg-linear-to-r ${config.gradient} text-white text-[10px] uppercase tracking-wider font-bold rounded-bl-xl shadow-sm`}
          >
            Most Popular
          </div>
        </div>
      )}

      {/* Current Plan Badge */}
      {isCurrentPlan && (
        <div className="absolute top-0 right-0 px-4 py-1.5 bg-green-500 text-white text-[10px] uppercase tracking-wider font-bold rounded-bl-xl shadow-sm">
          Current Plan
        </div>
      )}

      {/* Header */}
      <div
        className={`relative ${variant === "full" ? "p-8 pb-4" : "p-6 pb-2"}`}
      >
        <div className="flex items-start justify-between mb-4">
          <div
            className={`${variant === "full" ? "w-14 h-14" : "w-12 h-12"} rounded-2xl bg-linear-to-br ${config.gradient} flex items-center justify-center text-white shadow-lg shadow-gray-200/50 transform transition-transform group-hover:scale-110`}
          >
            <Icon className={variant === "full" ? "w-7 h-7" : "w-6 h-6"} />
          </div>
        </div>

        <div>
          <h3
            className={`font-heading font-bold text-gray-900 ${variant === "full" ? "text-2xl mb-2" : "text-xl mb-1"}`}
          >
            {plan.name}
          </h3>
          {(variant === "full" || plan.description) && (
            <p className="text-sm text-gray-500 leading-relaxed min-h-[40px] line-clamp-2">
              {plan.description || "Everything you need to get started"}
            </p>
          )}
        </div>
      </div>

      {/* Price */}
      <div
        className={`${variant === "full" ? "px-8 pb-8" : "px-6 pb-6"} border-b border-gray-100/50`}
      >
        <div className="flex items-baseline gap-1">
          <span
            className={`${variant === "full" ? "text-5xl" : "text-4xl"} font-heading font-black text-gray-900 tracking-tight`}
          >
            {formatPrice(monthlyPrice, currency)}
          </span>
          <span className="text-gray-500 font-medium text-lg">/mo</span>
        </div>

        {billingCycle === "yearly" && (
          <div className="flex items-center gap-2 mt-2">
            <p className="text-sm text-gray-500 font-medium">
              Billed {formatPrice(plan.price, currency)} yearly
            </p>
            {annualSavings > 0 && (
              <span className="inline-flex items-center text-xs px-2 py-0.5 bg-green-100 text-green-700 font-bold rounded-full">
                <TicketPercent className="w-3 h-3 mr-1" />
                Save {formatPrice(annualSavings, currency)}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Benefits */}
      <div
        className={`${variant === "full" ? "p-8 pt-6" : "p-6 pt-4"} flex-1 flex flex-col`}
      >
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">
          Features
        </p>

        <div className="space-y-4 mb-8 flex-1">
          {/* Core Features with Icons (Full Variant Only) */}
          {variant === "full" && coreFeatures && coreFeatures.length > 0 && (
            <div className="space-y-3 mb-4">
              {coreFeatures.map((feature, i) => {
                const FeatureIcon = feature.icon;
                return (
                  <div key={i} className="flex gap-3 items-center">
                    <div
                      className={`p-1.5 rounded-lg ${config.bgLight} shrink-0 mt-0.5`}
                    >
                      <FeatureIcon className={`w-4 h-4 ${config.textColor}`} />
                    </div>
                    <span className="text-sm font-semibold text-gray-700 leading-snug">
                      {feature.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* CTA Button */}
        <Button
          onClick={() => onSubscribe(plan)}
          disabled={isProcessing || isCurrentPlan}
          className={`w-full h-12 text-sm font-bold tracking-wide rounded-xl shadow-lg transition-all duration-300 transform active:scale-95 ${
            isCurrentPlan
              ? "bg-gray-100 text-gray-400 shadow-none border border-gray-200 cursor-not-allowed"
              : `text-white bg-linear-to-r ${config.gradient} shadow-md ${config.shadowColor} hover:shadow-xl hover:opacity-90`
          }`}
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : isCurrentPlan ? (
            currentPlanCtaLabel
          ) : (
            <>
              {ctaLabel}
              <ArrowRight className="w-4 h-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
}
