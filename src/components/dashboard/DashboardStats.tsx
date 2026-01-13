"use client";

import { motion } from "motion/react";
import {
  Zap,
  Crown,
  ShoppingBag,
  Heart,
  TrendingUp,
  TrendingDown,
} from "lucide-react";

interface StatCard {
  label: string;
  value: string | number;
  icon: React.ElementType;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  subtitle?: string;
  color: "primary" | "purple" | "green" | "pink";
}

interface DashboardStatsProps {
  credits: {
    available: number;
    trend?: number;
  };
  subscription: {
    status: string;
    renewsIn?: number | null;
  };
  orders: {
    count: number;
    trend?: number;
  };
  saved: {
    count: number;
  };
}

const colorConfig = {
  primary: {
    bg: "bg-red-50",
    icon: "text-us-primary",
    trend: "text-us-primary",
  },
  purple: {
    bg: "bg-purple-50",
    icon: "text-purple-600",
    trend: "text-purple-600",
  },
  green: {
    bg: "bg-green-50",
    icon: "text-green-600",
    trend: "text-green-600",
  },
  pink: {
    bg: "bg-pink-50",
    icon: "text-pink-600",
    trend: "text-pink-600",
  },
};

export function DashboardStats({
  credits,
  subscription,
  orders,
  saved,
}: DashboardStatsProps) {
  const stats: StatCard[] = [
    {
      label: "AI Credits",
      value: credits.available.toLocaleString(),
      icon: Zap,
      trend: credits.trend
        ? { value: credits.trend, isPositive: credits.trend > 0 }
        : undefined,
      subtitle: "Available credits",
      color: "primary",
    },
    {
      label: "Subscription",
      value: subscription.status,
      icon: Crown,
      subtitle:
        subscription.renewsIn !== null && subscription.renewsIn !== undefined
          ? `Renews in ${subscription.renewsIn} days`
          : "No active subscription",
      color: "purple",
    },
    {
      label: "Total Orders",
      value: orders.count,
      icon: ShoppingBag,
      trend: orders.trend
        ? { value: orders.trend, isPositive: true }
        : undefined,
      subtitle: "Purchases made",
      color: "green",
    },
    {
      label: "Saved Items",
      value: saved.count,
      icon: Heart,
      subtitle: "In your wishlist",
      color: "pink",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        const colors = colorConfig[stat.color];

        return (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="glass-feature-card p-5 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between mb-3">
              <div
                className={`w-10 h-10 ${colors.bg} rounded-xl flex items-center justify-center`}
              >
                <Icon className={`w-5 h-5 ${colors.icon}`} />
              </div>
              {stat.trend && (
                <div
                  className={`flex items-center gap-1 text-xs font-medium ${
                    stat.trend.isPositive ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {stat.trend.isPositive ? (
                    <TrendingUp className="w-3 h-3" />
                  ) : (
                    <TrendingDown className="w-3 h-3" />
                  )}
                  <span>{Math.abs(stat.trend.value)}%</span>
                </div>
              )}
            </div>

            <div>
              <motion.p
                className="text-2xl font-bold text-us-headline font-heading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: index * 0.1 + 0.2 }}
              >
                {stat.value}
              </motion.p>
              <p className="text-sm font-medium text-gray-600 mt-0.5">
                {stat.label}
              </p>
              {stat.subtitle && (
                <p className="text-xs text-gray-400 mt-1">{stat.subtitle}</p>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

export default DashboardStats;
