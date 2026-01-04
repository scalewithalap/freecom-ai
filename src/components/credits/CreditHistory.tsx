"use client";

import { useState, useEffect } from "react";
import {
  Loader2,
  ArrowUpCircle,
  ArrowDownCircle,
  RefreshCw,
  Gift,
  Settings2,
} from "lucide-react";
import { format } from "date-fns";

interface CreditTransaction {
  id: string;
  transactionType: string;
  creditsDelta: number;
  creditsBefore: number;
  creditsAfter: number;
  feature: string | null;
  description: string | null;
  createdAt: string;
}

interface CreditHistoryProps {
  limit?: number;
  showHeader?: boolean;
}

const TRANSACTION_CONFIG: Record<
  string,
  { label: string; icon: React.ElementType; color: string; bgColor: string }
> = {
  subscription_grant: {
    label: "Monthly Credits",
    icon: RefreshCw,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  subscription_reset: {
    label: "Credits Reset",
    icon: RefreshCw,
    color: "text-blue-600",
    bgColor: "bg-blue-50",
  },
  usage: {
    label: "Used",
    icon: ArrowDownCircle,
    color: "text-red-600",
    bgColor: "bg-red-50",
  },
  topup_purchase: {
    label: "Top-up Purchase",
    icon: ArrowUpCircle,
    color: "text-purple-600",
    bgColor: "bg-purple-50",
  },
  refund: {
    label: "Refund",
    icon: ArrowUpCircle,
    color: "text-green-600",
    bgColor: "bg-green-50",
  },
  admin_adjustment: {
    label: "Adjustment",
    icon: Settings2,
    color: "text-gray-600",
    bgColor: "bg-gray-50",
  },
  promotion: {
    label: "Bonus Credits",
    icon: Gift,
    color: "text-amber-600",
    bgColor: "bg-amber-50",
  },
};

const FEATURE_LABELS: Record<string, string> = {
  content_studio: "Content Studio",
  business_brain: "Business Brain",
  prompt_library: "Prompt Library",
  document_review: "Document Review",
  support_chat: "Support Chat",
};

export function CreditHistory({
  limit = 20,
  showHeader = true,
}: CreditHistoryProps) {
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, [limit]);

  const fetchHistory = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/credits/history?limit=${limit}`);
      if (response.ok) {
        const data = await response.json();
        setTransactions(data.transactions || []);
      }
    } catch (error) {
      console.error("Error fetching credit history:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500">No credit transactions yet</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden">
      {showHeader && (
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-bold text-gray-900">Credit History</h3>
        </div>
      )}

      <div className="divide-y divide-gray-50">
        {transactions.map((tx) => {
          const config =
            TRANSACTION_CONFIG[tx.transactionType] || TRANSACTION_CONFIG.usage;
          const Icon = config.icon;
          const isPositive = tx.creditsDelta > 0;

          return (
            <div key={tx.id} className="p-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-4">
                <div
                  className={`w-10 h-10 ${config.bgColor} rounded-xl flex items-center justify-center`}
                >
                  <Icon className={`w-5 h-5 ${config.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{config.label}</p>
                    {tx.feature && (
                      <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {FEATURE_LABELS[tx.feature] || tx.feature}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500 truncate">
                    {tx.description ||
                      format(new Date(tx.createdAt), "MMM d, yyyy 'at' h:mm a")}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`font-bold ${isPositive ? "text-green-600" : "text-red-600"}`}
                  >
                    {isPositive ? "+" : ""}
                    {tx.creditsDelta}
                  </p>
                  <p className="text-xs text-gray-500">
                    Balance: {tx.creditsAfter}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
