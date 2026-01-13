"use client";

import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  TooltipProps,
} from "recharts";
import { format, subDays, parseISO } from "date-fns";
import { Loader2 } from "lucide-react";

interface CreditTransaction {
  id: string;
  transactionType: string;
  creditsDelta: number;
  feature: string | null;
  createdAt: string;
}

interface CreditUsageChartProps {
  transactions: CreditTransaction[];
  isLoading?: boolean;
  daysToShow?: number;
}

const FEATURE_COLORS: Record<string, string> = {
  content_studio: "#cb0000",
  business_brain: "#9810fa",
  prompt_library: "#f5a623",
  document_review: "#10b981",
  support_chat: "#3b82f6",
  audio_lab: "#ec4899",
  growth_engine: "#06b6d4",
  cinematic_creator: "#8b5cf6",
  unknown: "#6b7280",
};

function CustomTooltip({
  active,
  payload,
  label,
}: TooltipProps<number, string>) {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl p-3 shadow-lg">
        <p className="font-medium text-gray-900 mb-2">{label}</p>
        <div className="space-y-1">
          {payload.map((entry, index) => (
            <div key={index} className="flex items-center gap-2 text-sm">
              <div
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span className="text-gray-600">{entry.name}:</span>
              <span className="font-medium text-gray-900">{entry.value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
}

export function CreditUsageChart({
  transactions,
  isLoading = false,
  daysToShow = 14,
}: CreditUsageChartProps) {
  // Transform transactions into daily usage by feature
  const chartData = useMemo(() => {
    const today = new Date();
    const days: Record<string, Record<string, number>> = {};

    // Initialize all days
    for (let i = daysToShow - 1; i >= 0; i--) {
      const date = format(subDays(today, i), "MMM d");
      days[date] = {};
    }

    // Aggregate transactions by day and feature
    transactions.forEach((tx) => {
      if (tx.transactionType !== "usage") return;

      const date = format(parseISO(tx.createdAt), "MMM d");
      if (days[date]) {
        const feature = tx.feature || "unknown";
        days[date][feature] =
          (days[date][feature] || 0) + Math.abs(tx.creditsDelta);
      }
    });

    // Convert to array format for Recharts
    return Object.entries(days).map(([date, features]) => ({
      date,
      ...features,
      total: Object.values(features).reduce((sum, val) => sum + val, 0),
    }));
  }, [transactions, daysToShow]);

  // Get unique features from data
  const features = useMemo(() => {
    const featureSet = new Set<string>();
    chartData.forEach((day) => {
      Object.keys(day).forEach((key) => {
        if (key !== "date" && key !== "total") {
          featureSet.add(key);
        }
      });
    });
    return Array.from(featureSet);
  }, [chartData]);

  if (isLoading) {
    return (
      <div className="glass-content-card p-6">
        <h3 className="font-heading font-bold text-lg text-us-headline mb-4">
          Credit Usage
        </h3>
        <div className="h-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
        </div>
      </div>
    );
  }

  const hasData = chartData.some((day) => day.total > 0);

  return (
    <div className="glass-content-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-bold text-lg text-us-headline">
          Credit Usage
        </h3>
        <span className="text-sm text-gray-500">Last {daysToShow} days</span>
      </div>

      {!hasData ? (
        <div className="h-64 flex items-center justify-center text-gray-400">
          <div className="text-center">
            <p className="text-lg font-medium">No usage data yet</p>
            <p className="text-sm">
              Start using AI tools to see your usage trends
            </p>
          </div>
        </div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <defs>
                {features.map((feature) => (
                  <linearGradient
                    key={feature}
                    id={`gradient-${feature}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={
                        FEATURE_COLORS[feature] || FEATURE_COLORS.unknown
                      }
                      stopOpacity={0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={
                        FEATURE_COLORS[feature] || FEATURE_COLORS.unknown
                      }
                      stopOpacity={0}
                    />
                  </linearGradient>
                ))}
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: "#6b7280" }}
                tickLine={false}
                axisLine={{ stroke: "#e5e7eb" }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#6b7280" }}
                tickLine={false}
                axisLine={false}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} />
              {features.map((feature) => (
                <Area
                  key={feature}
                  type="monotone"
                  dataKey={feature}
                  stackId="1"
                  stroke={FEATURE_COLORS[feature] || FEATURE_COLORS.unknown}
                  fill={`url(#gradient-${feature})`}
                  name={feature
                    .replace(/_/g, " ")
                    .replace(/\b\w/g, (l) => l.toUpperCase())}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Legend */}
      {hasData && features.length > 0 && (
        <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-gray-100">
          {features.map((feature) => (
            <div key={feature} className="flex items-center gap-2 text-sm">
              <div
                className="w-3 h-3 rounded-full"
                style={{
                  backgroundColor:
                    FEATURE_COLORS[feature] || FEATURE_COLORS.unknown,
                }}
              />
              <span className="text-gray-600">
                {feature
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase())}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default CreditUsageChart;
