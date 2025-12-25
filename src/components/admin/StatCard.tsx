"use client";

import { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown } from "lucide-react";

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
}

export function StatCard({
  title,
  value,
  icon: Icon,
  iconBgColor = "bg-[#CB0000]/10",
  iconColor = "text-[#CB0000]",
  trend,
  comparison,
}: StatCardProps) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-gray-500 text-sm mb-2">{title}</p>
          <div className="flex items-baseline gap-3">
            <p className="font-heading text-3xl font-bold text-[#070707]">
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
