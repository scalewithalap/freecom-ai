"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useUser } from "@clerk/nextjs";

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  price: number;
  billingInterval: "month" | "year";
  discountPercent: number;
  features: string[];
  isPopular: boolean;
}

interface Subscription {
  id: string;
  status:
    | "active"
    | "paused"
    | "past_due"
    | "cancelled"
    | "trialing"
    | "expired";
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  gracePeriodEndsAt: string | null;
  plan: SubscriptionPlan | null;
}

interface SubscriptionContextValue {
  isLoading: boolean;
  isSubscriber: boolean;
  subscription: Subscription | null;
  discountPercent: number;
  canAccessExclusive: boolean;
  isInGracePeriod: boolean;
  gracePeriodEndsAt: string | null;
  refresh: () => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(
  null
);

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const { isSignedIn, isLoaded } = useUser();
  const [isLoading, setIsLoading] = useState(true);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [discountPercent, setDiscountPercent] = useState(0);

  const fetchSubscription = useCallback(async () => {
    if (!isSignedIn) {
      setSubscription(null);
      setDiscountPercent(0);
      setIsLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/subscription");
      if (res.ok) {
        const data = await res.json();
        setSubscription(data.subscription);
        setDiscountPercent(data.discountPercent || 0);
      } else {
        setSubscription(null);
        setDiscountPercent(0);
      }
    } catch (error) {
      console.error("Failed to fetch subscription:", error);
      setSubscription(null);
      setDiscountPercent(0);
    } finally {
      setIsLoading(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (isLoaded) {
      fetchSubscription();
    }
  }, [isLoaded, fetchSubscription]);

  // Determine subscription status
  const isSubscriber =
    subscription !== null &&
    ["active", "trialing", "past_due"].includes(subscription.status);

  const canAccessExclusive = isSubscriber;

  const isInGracePeriod =
    subscription?.status === "past_due" &&
    subscription.gracePeriodEndsAt !== null;

  const value: SubscriptionContextValue = {
    isLoading,
    isSubscriber,
    subscription,
    discountPercent: isSubscriber ? discountPercent : 0,
    canAccessExclusive,
    isInGracePeriod,
    gracePeriodEndsAt: subscription?.gracePeriodEndsAt || null,
    refresh: fetchSubscription,
  };

  return (
    <SubscriptionContext.Provider value={value}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const context = useContext(SubscriptionContext);
  if (!context) {
    throw new Error(
      "useSubscription must be used within a SubscriptionProvider"
    );
  }
  return context;
}

// Lightweight hook that doesn't throw if outside provider (for optional usage)
export function useSubscriptionOptional(): SubscriptionContextValue | null {
  return useContext(SubscriptionContext);
}
