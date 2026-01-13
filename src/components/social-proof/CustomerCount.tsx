"use client";

import { useEffect, useState } from "react";
import { Users, TrendingUp, Star } from "lucide-react";
import { siteConfig } from "@/lib/site-config";

interface CustomerCountProps {
  variant?: "default" | "compact" | "banner";
  className?: string;
}

export function CustomerCount({
  variant = "default",
  className = "",
}: CustomerCountProps) {
  const [count, setCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCount = async () => {
      try {
        const res = await fetch("/api/stats/customers");
        if (res.ok) {
          const data = await res.json();
          setCount(data.count || 0);
        }
      } catch (error) {
        console.error("Failed to fetch customer count:", error);
        // Fallback to a reasonable default
        setCount(5000);
      } finally {
        setLoading(false);
      }
    };

    fetchCount();
  }, []);

  // Format number with suffix
  const formatCount = (num: number): string => {
    if (num >= 10000) {
      return `${Math.floor(num / 1000)}k+`;
    }
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k+`;
    }
    return `${num}+`;
  };

  if (loading) {
    return null;
  }

  if (variant === "compact") {
    return (
      <span className={`inline-flex items-center gap-1.5 text-sm ${className}`}>
        <Users className="w-4 h-4 text-us-primary" />
        <span className="font-semibold">{formatCount(count)}</span> happy
        customers
      </span>
    );
  }

  if (variant === "banner") {
    return (
      <div
        className={`bg-linear-to-r from-us-primary to-purple-600 text-white py-2 px-4 ${className}`}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-sm">
          <TrendingUp className="w-4 h-4" />
          <span>
            Join <strong>{formatCount(count)}</strong> designers & creators who{" "}
            {siteConfig.branding.customerTrustText}
          </span>
        </div>
      </div>
    );
  }

  // Default variant
  return (
    <div
      className={`flex items-center gap-3 p-4 bg-linear-to-r from-gray-50 to-purple-50 rounded-xl ${className}`}
    >
      <div className="w-12 h-12 bg-linear-to-br from-us-primary to-purple-600 rounded-full flex items-center justify-center">
        <Users className="w-6 h-6 text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-us-headline">
          {formatCount(count)}
        </p>
        <p className="text-sm text-gray-600">Happy Customers</p>
      </div>
      <div className="ml-auto flex items-center gap-1 text-[#F5A623]">
        <Star className="w-4 h-4 fill-current" />
        <Star className="w-4 h-4 fill-current" />
        <Star className="w-4 h-4 fill-current" />
        <Star className="w-4 h-4 fill-current" />
        <Star className="w-4 h-4 fill-current" />
      </div>
    </div>
  );
}

// Social proof banner for homepage
export function SocialProofBanner({ className = "" }: { className?: string }) {
  return (
    <div
      className={`bg-us-headline text-white py-3 overflow-hidden ${className}`}
    >
      <div className="animate-marquee flex items-center gap-8 whitespace-nowrap">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="flex items-center gap-8">
            <span className="flex items-center gap-2">
              <span className="text-green-400">✓</span>
              <span>10,000+ Downloads</span>
            </span>
            <span className="text-gray-500">•</span>
            <span className="flex items-center gap-2">
              <span className="text-[#F5A623]">★</span>
              <span>4.9/5 Average Rating</span>
            </span>
            <span className="text-gray-500">•</span>
            <span className="flex items-center gap-2">
              <span className="text-purple-400">♥</span>
              <span>Used by Fortune 500 Companies</span>
            </span>
            <span className="text-gray-500">•</span>
          </div>
        ))}
      </div>
    </div>
  );
}
