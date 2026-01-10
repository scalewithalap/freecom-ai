"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  TooltipProps,
} from "recharts";
import { Loader2 } from "lucide-react";

interface CreditTransaction {
  id: string;
  transactionType: string;
  creditsDelta: number;
  feature: string | null;
  createdAt: string;
}

interface ToolUsageChartProps {
  transactions: CreditTransaction[];
  isLoading?: boolean;
}

const FEATURE_CONFIG: Record<string, { label: string; color: string }> = {
  content_studio: { label: "Content Studio", color: "#cb0000" },
  business_brain: { label: "Business Brain", color: "#9810fa" },
  prompt_library: { label: "Prompt Library", color: "#f5a623" },
  document_review: { label: "Document Review", color: "#10b981" },
  support_chat: { label: "Support Chat", color: "#3b82f6" },
  audio_lab: { label: "Audio Lab", color: "#ec4899" },
  growth_engine: { label: "Growth Engine", color: "#06b6d4" },
  cinematic_creator: { label: "Cinematic Creator", color: "#8b5cf6" },
};

function CustomTooltip({ active, payload }: TooltipProps<number, string>) {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white/95 backdrop-blur-sm border border-gray-200 rounded-xl p-3 shadow-lg">
        <p className="font-medium text-gray-900">{data.label}</p>
        <p className="text-sm text-gray-600">
          <span className="font-bold text-zh-headline">{data.credits}</span>{" "}
          credits used
        </p>
      </div>
    );
  }
  return null;
}

export function ToolUsageChart({
  transactions,
  isLoading = false,
}: ToolUsageChartProps) {
  // Aggregate usage by feature
  const chartData = useMemo(() => {
    const featureUsage: Record<string, number> = {};

    transactions.forEach((tx) => {
      if (tx.transactionType !== "usage" || !tx.feature) return;
      featureUsage[tx.feature] =
        (featureUsage[tx.feature] || 0) + Math.abs(tx.creditsDelta);
    });

    return Object.entries(featureUsage)
      .map(([feature, credits]) => ({
        feature,
        label: FEATURE_CONFIG[feature]?.label || feature.replace(/_/g, " "),
        credits,
        color: FEATURE_CONFIG[feature]?.color || "#6b7280",
      }))
      .sort((a, b) => b.credits - a.credits);
  }, [transactions]);

  if (isLoading) {
    return (
      <div className="glass-content-card p-6">
        <h3 className="font-heading font-bold text-lg text-zh-headline mb-4">
          Tool Usage
        </h3>
        <div className="h-64 flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-zh-primary animate-spin" />
        </div>
      </div>
    );
  }

  const hasData = chartData.length > 0;

  return (
    <div className="glass-content-card p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-heading font-bold text-lg text-zh-headline">
          Tool Usage
        </h3>
        <span className="text-sm text-gray-500">All time</span>
      </div>

      {!hasData ? (
        <div className="h-64 flex items-center justify-center text-gray-400">
          <div className="text-center">
            <p className="text-lg font-medium">No tool usage yet</p>
            <p className="text-sm">
              Use AI tools to see which ones you use most
            </p>
          </div>
        </div>
      ) : (
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#e5e7eb"
                horizontal={false}
              />
              <XAxis
                type="number"
                tick={{ fontSize: 12, fill: "#6b7280" }}
                tickLine={false}
                axisLine={{ stroke: "#e5e7eb" }}
              />
              <YAxis
                type="category"
                dataKey="label"
                tick={{ fontSize: 12, fill: "#6b7280" }}
                tickLine={false}
                axisLine={false}
                width={120}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: "rgba(0,0,0,0.05)" }}
              />
              <Bar dataKey="credits" radius={[0, 4, 4, 0]} maxBarSize={32}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Summary stats */}
      {hasData && (
        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
          <div>
            <p className="text-sm text-gray-500">Most Used</p>
            <p className="font-semibold text-zh-headline">
              {chartData[0]?.label}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Total Credits Used</p>
            <p className="font-semibold text-zh-headline">
              {chartData
                .reduce((sum, item) => sum + item.credits, 0)
                .toLocaleString()}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export default ToolUsageChart;
