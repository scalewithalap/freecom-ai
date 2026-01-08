"use client";

import { Shield, Zap, CreditCard, Lock, RefreshCcw } from "lucide-react";

interface TrustBadgesProps {
  variant?: "default" | "compact" | "footer";
  className?: string;
}

export function TrustBadges({
  variant = "default",
  className = "",
}: TrustBadgesProps) {
  const badges = [
    {
      icon: Shield,
      title: "Secure Payment",
      description: "256-bit SSL encryption",
      color: "text-green-600",
      bgColor: "bg-green-50",
    },
    {
      icon: RefreshCcw,
      title: "30-Day Guarantee",
      description: "Money-back, no questions",
      color: "text-blue-600",
      bgColor: "bg-blue-50",
    },
    {
      icon: Zap,
      title: "Instant Access",
      description: "Download immediately",
      color: "text-[#F5A623]",
      bgColor: "bg-amber-50",
    },
    {
      icon: Lock,
      title: "Lifetime Access",
      description: "Buy once, own forever",
      color: "text-purple-600",
      bgColor: "bg-purple-50",
    },
  ];

  if (variant === "compact") {
    return (
      <div className={`flex items-center gap-4 flex-wrap ${className}`}>
        {badges.map((badge) => (
          <div
            key={badge.title}
            className="flex items-center gap-1.5 text-sm text-gray-600"
          >
            <badge.icon className={`w-4 h-4 ${badge.color}`} />
            <span>{badge.title}</span>
          </div>
        ))}
      </div>
    );
  }

  if (variant === "footer") {
    return (
      <div className={`grid grid-cols-2 md:grid-cols-4 gap-4 ${className}`}>
        {badges.map((badge) => (
          <div key={badge.title} className="text-center">
            <div
              className={`w-10 h-10 ${badge.bgColor} rounded-full flex items-center justify-center mx-auto mb-2`}
            >
              <badge.icon className={`w-5 h-5 ${badge.color}`} />
            </div>
            <p className="font-medium text-sm text-zh-headline">
              {badge.title}
            </p>
            <p className="text-xs text-gray-500">{badge.description}</p>
          </div>
        ))}
      </div>
    );
  }

  // Default variant - horizontal cards
  return (
    <div className={`grid grid-cols-2 md:grid-cols-4 gap-3 ${className}`}>
      {badges.map((badge) => (
        <div
          key={badge.title}
          className={`${badge.bgColor} rounded-xl p-4 flex flex-col items-center text-center`}
        >
          <badge.icon className={`w-6 h-6 ${badge.color} mb-2`} />
          <p className="font-semibold text-sm text-zh-headline">
            {badge.title}
          </p>
          <p className="text-xs text-gray-500 mt-0.5">{badge.description}</p>
        </div>
      ))}
    </div>
  );
}

// Inline trust badges for checkout
export function CheckoutTrustBadges() {
  return (
    <div className="flex items-center justify-center gap-6 py-3 border-t border-b border-gray-200">
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <Shield className="w-4 h-4 text-green-600" />
        <span>Secure Payment</span>
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <Zap className="w-4 h-4 text-[#F5A623]" />
        <span>Instant Access</span>
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-600">
        <RefreshCcw className="w-4 h-4 text-blue-600" />
        <span>30-Day Guarantee</span>
      </div>
    </div>
  );
}

// Payment methods display
export function PaymentMethods() {
  return (
    <div className="flex items-center justify-center gap-3 py-4">
      <CreditCard className="w-5 h-5 text-gray-400" />
      <div className="flex gap-2">
        <div className="bg-white rounded px-3 py-1.5 text-xs font-bold text-blue-800 shadow-sm border">
          VISA
        </div>
        <div className="bg-white rounded px-3 py-1.5 text-xs font-bold shadow-sm border">
          <span className="text-red-500">●</span>
          <span className="text-yellow-500">●</span>
        </div>
        <div className="bg-white rounded px-3 py-1.5 text-xs font-bold text-blue-800 shadow-sm border">
          PayPal
        </div>
        <div className="bg-white rounded px-3 py-1.5 text-xs font-bold text-gray-800 shadow-sm border">
          Apple Pay
        </div>
      </div>
    </div>
  );
}
