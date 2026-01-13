"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  Legend,
  Line,
} from "recharts";

// ============================================
// TYPES
// ============================================

export interface RevenueDataPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface ProductPerformance {
  product_id: string;
  product_name: string;
  quantity: number;
  revenue: number;
}

export interface FunnelStage {
  stage: string;
  value: number;
  percentage: number;
  isEstimated?: boolean;
}

export interface CustomerAcquisitionData {
  date: string;
  newCustomers: number;
  totalCustomers: number;
}

// ============================================
// CUSTOM TOOLTIP COMPONENT
// ============================================

const CustomTooltip = ({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean;
  payload?: { value: number; name: string; color: string }[];
  label?: string;
  formatter?: (value: number, name: string) => string;
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="bg-[#0B0B0B] text-white px-4 py-3 rounded-lg shadow-lg border border-gray-800">
      <p className="text-gray-400 text-sm mb-2">{label}</p>
      {payload.map((entry, index) => (
        <p
          key={index}
          className="text-sm font-medium"
          style={{ color: entry.color }}
        >
          {entry.name}:{" "}
          {formatter ? formatter(entry.value, entry.name) : entry.value}
        </p>
      ))}
    </div>
  );
};

// ============================================
// REVENUE CHART
// ============================================

interface RevenueChartProps {
  data: RevenueDataPoint[];
  period: string;
}

export function RevenueChart({ data, period }: RevenueChartProps) {
  const formatXAxis = (value: string) => {
    if (period === "monthly") {
      const [, month] = value.split("-");
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      return monthNames[parseInt(month) - 1] || value;
    }
    if (period === "weekly") {
      const date = new Date(value);
      return `W${Math.ceil(date.getDate() / 7)}`;
    }
    // Daily - show day/month
    const date = new Date(value);
    return `${date.getDate()}/${date.getMonth() + 1}`;
  };

  const formatTooltipValue = (value: number, name: string) => {
    if (name === "Revenue") return `$${value.toLocaleString()}`;
    return value.toString();
  };

  return (
    <div className="w-full h-[350px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--us-primary)"
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor="var(--us-primary)"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e5e5e5"
            vertical={false}
          />
          <XAxis
            dataKey="date"
            tickFormatter={formatXAxis}
            tick={{ fill: "#6b7280", fontSize: 12 }}
            axisLine={{ stroke: "#e5e5e5" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(value) =>
              `$${value >= 1000 ? `${(value / 1000).toFixed(0)}k` : value}`
            }
            tick={{ fill: "#6b7280", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<CustomTooltip formatter={formatTooltipValue} />} />
          <Legend />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Revenue"
            stroke="var(--us-primary)"
            strokeWidth={2}
            fill="url(#revenueGradient)"
          />
          <Line
            type="monotone"
            dataKey="orders"
            name="Orders"
            stroke="purple-600"
            strokeWidth={2}
            dot={false}
            yAxisId={0}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ============================================
// BEST SELLING PRODUCTS CHART
// ============================================

interface ProductsChartProps {
  data: ProductPerformance[];
}

export function ProductsChart({ data }: ProductsChartProps) {
  const chartData = data.slice(0, 8).map((p) => ({
    name:
      p.product_name.length > 20
        ? p.product_name.substring(0, 18) + "..."
        : p.product_name,
    fullName: p.product_name,
    quantity: p.quantity,
    revenue: p.revenue,
  }));

  const COLORS = [
    "var(--us-primary)",
    "#E02020",
    "purple-600",
    "#8833FF",
    "#FF6B6B",
    "#845EC2",
    "#D65DB1",
    "#FF9671",
  ];

  return (
    <div className="w-full h-[350px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="#e5e5e5"
            horizontal={true}
            vertical={false}
          />
          <XAxis
            type="number"
            tick={{ fill: "#6b7280", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            dataKey="name"
            type="category"
            tick={{ fill: "#374151", fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={100}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const data = payload[0].payload;
              return (
                <div className="bg-[#0B0B0B] text-white px-4 py-3 rounded-lg shadow-lg border border-gray-800">
                  <p className="font-medium mb-1">{data.fullName}</p>
                  <p className="text-sm text-gray-300">
                    Quantity: {data.quantity}
                  </p>
                  <p className="text-sm text-green-400">
                    Revenue: ${data.revenue.toLocaleString()}
                  </p>
                </div>
              );
            }}
          />
          <Bar dataKey="quantity" name="Units Sold" radius={[0, 4, 4, 0]}>
            {chartData.map((_, index) => (
              <Cell
                key={`cell-${index}`}
                fill={COLORS[index % COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

// ============================================
// CONVERSION FUNNEL CHART
// ============================================

interface FunnelChartProps {
  data: FunnelStage[];
}

export function FunnelChart({ data }: FunnelChartProps) {
  const FUNNEL_COLORS = [
    "var(--us-primary)",
    "#E02020",
    "purple-600",
    "#8833FF",
  ];

  return (
    <div className="w-full space-y-4">
      {data.map((stage, index) => (
        <div key={stage.stage} className="relative">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              {stage.stage}
            </span>
            <span className="text-sm text-gray-500">
              {stage.value.toLocaleString()} ({stage.percentage}%)
            </span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-10 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out flex items-center justify-center"
              style={{
                width: `${stage.percentage}%`,
                backgroundColor: FUNNEL_COLORS[index % FUNNEL_COLORS.length],
                minWidth: stage.percentage > 0 ? "40px" : "0",
              }}
            >
              {stage.percentage >= 15 && (
                <span className="text-white text-sm font-medium">
                  {stage.percentage}%
                </span>
              )}
            </div>
          </div>
          {index < data.length - 1 && (
            <div className="absolute -bottom-3 left-1/2 transform -translate-x-1/2 text-gray-400 text-xs">
              ↓{" "}
              {data[index + 1]?.value > 0
                ? Math.round((data[index + 1].value / stage.value) * 100)
                : 0}
              %
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ============================================
// CUSTOMER ACQUISITION CHART (METRICS CARDS)
// ============================================

interface MetricsCardsProps {
  metrics: {
    totalCustomers: number;
    newCustomers: number;
    repeatCustomers: number;
    repeatRate: number;
    averageOrderValue: number;
    customerLifetimeValue: number;
  };
  period: string;
}

export function MetricsCards({ metrics, period }: MetricsCardsProps) {
  const periodLabel =
    period === "daily"
      ? "Today"
      : period === "weekly"
        ? "This Week"
        : "This Month";

  const cards = [
    {
      label: "Total Customers",
      value: metrics.totalCustomers.toLocaleString(),
      subLabel: "All time",
      color: "bg-blue-500",
    },
    {
      label: "New Customers",
      value: metrics.newCustomers.toLocaleString(),
      subLabel: periodLabel,
      color: "bg-green-500",
    },
    {
      label: "Repeat Customers",
      value: metrics.repeatCustomers.toLocaleString(),
      subLabel: `${metrics.repeatRate}% repeat rate`,
      color: "bg-purple-500",
    },
    {
      label: "Avg. Order Value",
      value: `$${metrics.averageOrderValue.toLocaleString()}`,
      subLabel: "Per order",
      color: "bg-orange-500",
    },
    {
      label: "Customer LTV",
      value: `$${metrics.customerLifetimeValue.toLocaleString()}`,
      subLabel: "Lifetime value",
      color: "bg-pink-500",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((card) => (
        <div
          key={card.label}
          className="bg-linear-to-br from-gray-50 to-white border border-gray-100 rounded-xl p-4 hover:shadow-md transition-shadow"
        >
          <div className={`w-2 h-2 ${card.color} rounded-full mb-2`} />
          <p className="text-gray-500 text-xs mb-1">{card.label}</p>
          <p className="text-xl font-bold text-gray-900">{card.value}</p>
          <p className="text-xs text-gray-400 mt-1">{card.subLabel}</p>
        </div>
      ))}
    </div>
  );
}

// ============================================
// PERIOD SELECTOR
// ============================================

interface PeriodSelectorProps {
  value: string;
  onChange: (period: string) => void;
}

export function PeriodSelector({ value, onChange }: PeriodSelectorProps) {
  const periods = [
    { id: "daily", label: "Daily" },
    { id: "weekly", label: "Weekly" },
    { id: "monthly", label: "Monthly" },
  ];

  return (
    <div className="flex bg-gray-100 rounded-lg p-1">
      {periods.map((period) => (
        <button
          key={period.id}
          onClick={() => onChange(period.id)}
          className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
            value === period.id
              ? "bg-white text-us-primary shadow-sm"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          {period.label}
        </button>
      ))}
    </div>
  );
}

// ============================================
// EMPTY STATE
// ============================================

export function EmptyAnalyticsState() {
  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg
          className="w-8 h-8 text-gray-400"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
          />
        </svg>
      </div>
      <h3 className="font-heading font-bold text-lg mb-2">
        No Analytics Data Yet
      </h3>
      <p className="text-gray-500 max-w-sm mx-auto">
        Analytics will appear here once you have completed orders. Start selling
        to see your performance metrics!
      </p>
    </div>
  );
}
