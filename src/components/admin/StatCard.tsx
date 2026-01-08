"use client";

import { LucideIcon, HelpCircle } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";
import { PremiumTooltip } from "@/components/ui/tooltip";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconBgColor?: string;
  iconColor?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  comparison?: {
    label: string;
    value: string | number;
  };
  tooltip?: {
    title: string;
    description: string;
  };
}

export function StatCard({
  title,
  value,
  icon: Icon,
  iconBgColor = "bg-zh-primary/10",
  iconColor = "text-zh-primary",
  trend,
  comparison,
  tooltip,
}: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-1.5 mb-2">
            <p className="text-gray-500 text-sm">{title}</p>
            {tooltip && (
              <PremiumTooltip
                title={tooltip.title}
                description={tooltip.description}
                side="top"
                size="md"
              >
                <button
                  type="button"
                  className="text-gray-400 hover:text-gray-600 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-zh-primary/30 focus-visible:ring-offset-1 rounded-full"
                  aria-label={`More info about ${title}`}
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                </button>
              </PremiumTooltip>
            )}
          </div>
          <div className="flex items-baseline gap-3">
            <p className="font-heading text-3xl font-bold text-zh-headline">
              {value}
            </p>
            {trend && (
              <span
                className={`flex items-center gap-1 text-sm font-medium ${
                  trend.isPositive ? "text-green-600" : "text-red-500"
                }`}
              >
                {trend.isPositive ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                {trend.isPositive ? "↑" : "↓"} {Math.abs(trend.value)}%
              </span>
            )}
          </div>
          {comparison && (
            <p className="text-gray-400 text-sm mt-2">
              {comparison.label}: {comparison.value}
            </p>
          )}
        </div>
        <div
          className={`w-12 h-12 ${iconBgColor} rounded-xl flex items-center justify-center`}
        >
          <Icon className={`w-6 h-6 ${iconColor}`} />
        </div>
      </div>
    </div>
  );
}
