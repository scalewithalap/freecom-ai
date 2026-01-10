"use client";

interface BillingIntervalToggleProps {
  billingCycle: "monthly" | "yearly";
  onToggle: (cycle: "monthly" | "yearly") => void;
  savingsLabel?: string;
  className?: string;
}

export function BillingIntervalToggle({
  billingCycle,
  onToggle,
  savingsLabel = "Save 50%",
  className = "",
}: BillingIntervalToggleProps) {
  return (
    <div className={`flex justify-center ${className}`}>
      <div className="inline-flex items-center gap-1 p-1 bg-gray-100 rounded-full">
        <button
          onClick={() => onToggle("monthly")}
          className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
            billingCycle === "monthly"
              ? "bg-white text-gray-900 shadow-sm font-semibold"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Monthly
        </button>
        <button
          onClick={() => onToggle("yearly")}
          className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
            billingCycle === "yearly"
              ? "bg-white text-gray-900 shadow-sm font-semibold"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          Yearly
          {savingsLabel && (
            <span className="px-2.5 py-1 bg-zh-primary text-white text-xs rounded-full font-semibold">
              {savingsLabel}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
