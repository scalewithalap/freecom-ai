"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import {
  Crown,
  Check,
  Loader2,
  CreditCard,
  Calendar,
  AlertTriangle,
  Pause,
  Play,
  X,
  Receipt,
  Package,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { usePaddle } from "@/components/providers/paddle-provider";
import { AccountNav } from "@/components/account/AccountNav";
import { HeroOrbs } from "@/components/shared/PageAnimations";
import { BillingIntervalToggle } from "@/components/pricing/BillingIntervalToggle";
import {
  PricingCard,
  SubscriptionPlan,
} from "@/components/pricing/PricingCard";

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

interface SubscriptionData {
  isSubscriber: boolean;
  subscription: Subscription | null;
  discountPercent: number;
}

interface Purchase {
  id: string;
  productName: string;
  price: number;
  orderId: string;
  purchasedAt: string;
}

export default function BillingPage() {
  const { user, isLoaded } = useUser();
  const { openCheckout } = usePaddle();
  const [loading, setLoading] = useState(true);
  const [subData, setSubData] = useState<SubscriptionData | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [subscribing, setSubscribing] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [subRes, plansRes, purchasesRes] = await Promise.all([
        fetch("/api/subscription"),
        fetch("/api/subscription/plans"),
        fetch("/api/purchases"),
      ]);

      if (subRes.ok) {
        const data = await subRes.json();
        setSubData(data);
      }

      if (plansRes.ok) {
        const data = await plansRes.json();
        setPlans(data.plans || []);
      }

      if (purchasesRes.ok) {
        const data = await purchasesRes.json();
        setPurchases(data.purchases || []);
      }
    } catch (error) {
      console.error("Failed to fetch billing data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && user) {
      fetchData();
    }
  }, [isLoaded, user, fetchData]);

  // Filter plans by billing interval
  const filteredPlans = plans.filter(
    (p) => p.billingInterval === (billingCycle === "monthly" ? "month" : "year")
  );

  // Calculate annual savings
  const getAnnualSavings = (plan: SubscriptionPlan) => {
    const monthly = plans.find(
      (p) =>
        (p.tierSlug === plan.tierSlug ||
          p.slug === plan.slug.replace("-yearly", "-monthly")) &&
        p.billingInterval === "month"
    );
    const annual = plans.find(
      (p) =>
        (p.tierSlug === plan.tierSlug ||
          p.slug === plan.slug.replace("-monthly", "-yearly")) &&
        p.billingInterval === "year"
    );
    if (monthly && annual) {
      return monthly.price * 12 - annual.price;
    }
    return 0;
  };

  const handleSubscribe = (plan: SubscriptionPlan) => {
    if (!plan.paddlePriceId) {
      toast.error("This plan is not configured yet. Please contact support.");
      return;
    }

    setSubscribing(plan.id);
    openCheckout({
      items: [{ priceId: plan.paddlePriceId, quantity: 1 }],
      customer: user?.emailAddresses[0]?.emailAddress
        ? { email: user.emailAddresses[0].emailAddress }
        : undefined,
      customData: {
        clerk_id: user?.id || "",
        plan_slug: plan.slug,
      },
      settings: {
        displayMode: "overlay",
        theme: "light",
        successUrl: `${window.location.origin}/account/billing?success=true`,
      },
    });
    setSubscribing(null);
  };

  const handleAction = async (action: "cancel" | "pause" | "resume") => {
    setActionLoading(action);
    try {
      const res = await fetch(`/api/subscription/${action}`, {
        method: "POST",
      });

      if (res.ok) {
        await fetchData();
        toast.success(
          `Subscription ${action === "cancel" ? "cancelled" : action === "pause" ? "paused" : "resumed"} successfully!`
        );
      } else {
        const data = await res.json();
        toast.error(data.error || `Failed to ${action} subscription`);
      }
    } catch (error) {
      console.error(`Failed to ${action} subscription:`, error);
      toast.error(`Failed to ${action} subscription`);
    } finally {
      setActionLoading(null);
    }
  };

  if (!isLoaded || loading) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="hidden lg:block w-64 shrink-0">
                <div className="glass-content-card p-4 h-96 animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="glass-content-card p-12 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const sub = subData?.subscription;
  const hasActiveSubscription = subData?.isSubscriber && sub;

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Page Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-heading text-3xl font-bold text-zh-headline">
              Billing & Subscription
            </h1>
            <p className="text-gray-600 mt-1">
              Manage your subscription, view payment history, and update billing
              preferences.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1">
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Main Content - 2/3 width */}
                <div className="lg:col-span-2 space-y-6">
                  {/* Current Subscription Status */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-content-card p-6"
                  >
                    <h2 className="font-heading font-bold text-xl text-zh-headline mb-6">
                      Current Subscription
                    </h2>

                    {hasActiveSubscription ? (
                      <div className="space-y-6">
                        {/* Grace Period Warning */}
                        {sub.status === "past_due" && sub.gracePeriodEndsAt && (
                          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-yellow-800">
                                Payment Failed
                              </p>
                              <p className="text-sm text-yellow-700">
                                Your subscription will be cancelled on{" "}
                                {new Date(
                                  sub.gracePeriodEndsAt
                                ).toLocaleDateString("en-US", {
                                  month: "long",
                                  day: "numeric",
                                  year: "numeric",
                                })}{" "}
                                unless you update your payment method.
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Cancellation Notice */}
                        {sub.cancelAtPeriodEnd && sub.currentPeriodEnd && (
                          <div className="bg-orange-50 border border-orange-200 rounded-xl p-4 flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                            <div>
                              <p className="font-semibold text-orange-800">
                                Subscription Ending
                              </p>
                              <p className="text-sm text-orange-700">
                                Your subscription will end on{" "}
                                {new Date(
                                  sub.currentPeriodEnd
                                ).toLocaleDateString("en-US", {
                                  month: "long",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                                . You&apos;ll lose access to premium features
                                after this date.
                              </p>
                            </div>
                          </div>
                        )}

                        {/* Plan Details */}
                        <div className="bg-linear-to-br from-zh-primary/5 to-purple-600/5 rounded-xl p-6">
                          <div className="flex items-center gap-4 mb-6">
                            <div className="w-14 h-14 bg-amber-100 rounded-xl flex items-center justify-center">
                              <Crown className="w-7 h-7 text-amber-500" />
                            </div>
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <h3 className="font-heading font-bold text-xl">
                                  {sub.plan?.name || "Premium Plan"}
                                </h3>
                                <Badge
                                  className={`${
                                    sub.status === "active"
                                      ? "bg-green-100 text-green-700"
                                      : sub.status === "past_due"
                                        ? "bg-yellow-100 text-yellow-700"
                                        : sub.status === "paused"
                                          ? "bg-blue-100 text-blue-700"
                                          : "bg-gray-100 text-gray-700"
                                  } border-0`}
                                >
                                  {sub.status === "active" &&
                                  sub.cancelAtPeriodEnd
                                    ? "Cancelling"
                                    : sub.status.charAt(0).toUpperCase() +
                                      sub.status.slice(1)}
                                </Badge>
                              </div>
                              <p className="text-gray-500">
                                ${sub.plan?.price || 9.99}/
                                {sub.plan?.billingInterval || "month"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-3xl font-bold text-zh-headline">
                                ${sub.plan?.price || 0}
                              </p>
                              <p className="text-sm text-gray-500">
                                per {sub.plan?.billingInterval || "month"}
                              </p>
                            </div>
                          </div>

                          <div className="grid sm:grid-cols-2 gap-4 mb-6">
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                              <CreditCard className="w-4 h-4 text-zh-primary" />
                              <span>
                                {subData.discountPercent}% discount on all
                                purchases
                              </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-700">
                              <Calendar className="w-4 h-4 text-zh-primary" />
                              <span>
                                {sub.currentPeriodEnd
                                  ? `Renews ${new Date(sub.currentPeriodEnd).toLocaleDateString()}`
                                  : "Active subscription"}
                              </span>
                            </div>
                          </div>

                          {sub.plan?.features && (
                            <div className="grid grid-cols-2 gap-3">
                              {sub.plan.features
                                .slice(0, 6)
                                .map((feature, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center gap-2 text-sm text-gray-700"
                                  >
                                    <Check className="w-4 h-4 text-green-500" />
                                    <span>{feature}</span>
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>

                        {/* Subscription Actions */}
                        <div className="flex flex-wrap gap-3 pt-4 border-t">
                          {sub.status === "active" &&
                            !sub.cancelAtPeriodEnd && (
                              <>
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className="text-gray-600"
                                    >
                                      <Pause className="w-4 h-4 mr-2" />
                                      Pause Subscription
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Pause Subscription?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Your subscription will be paused at the
                                        end of your current billing period. You
                                        can resume anytime.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>
                                        Cancel
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleAction("pause")}
                                        className="bg-blue-600 hover:bg-blue-700"
                                      >
                                        {actionLoading === "pause" ? (
                                          <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                          "Pause Subscription"
                                        )}
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>

                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button
                                      variant="outline"
                                      className="text-red-600 border-red-200 hover:bg-red-50"
                                    >
                                      <X className="w-4 h-4 mr-2" />
                                      Cancel Subscription
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>
                                        Cancel Subscription?
                                      </AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Your subscription will be cancelled at
                                        the end of your current billing period.
                                        You&apos;ll lose access to premium
                                        features including your{" "}
                                        {subData.discountPercent}% discount.
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>
                                        Keep Subscription
                                      </AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => handleAction("cancel")}
                                        className="bg-red-600 hover:bg-red-700"
                                      >
                                        {actionLoading === "cancel" ? (
                                          <Loader2 className="w-4 h-4 animate-spin" />
                                        ) : (
                                          "Cancel Subscription"
                                        )}
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </>
                            )}

                          {sub.status === "paused" && (
                            <Button
                              onClick={() => handleAction("resume")}
                              className="bg-green-600 hover:bg-green-700 text-white"
                              disabled={actionLoading === "resume"}
                            >
                              {actionLoading === "resume" ? (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              ) : (
                                <Play className="w-4 h-4 mr-2" />
                              )}
                              Resume Subscription
                            </Button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <Crown className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="font-heading font-bold text-xl text-zh-headline mb-2">
                          No Active Subscription
                        </h3>
                        <p className="text-gray-500 mb-6">
                          Upgrade to Premium to unlock exclusive benefits and
                          discounts.
                        </p>
                      </div>
                    )}
                  </motion.div>

                  {/* Available Plans */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="glass-content-card p-6"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <h2 className="font-heading font-bold text-xl text-zh-headline">
                        {hasActiveSubscription
                          ? "Change Plan"
                          : "Available Plans"}
                      </h2>

                      {/* Billing Toggle */}
                      <BillingIntervalToggle
                        billingCycle={billingCycle}
                        onToggle={setBillingCycle}
                        savingsLabel="Save 50%"
                      />
                    </div>

                    {filteredPlans.length > 0 ? (
                      <div className="grid md:grid-cols-2 gap-6">
                        {filteredPlans.map((plan) => {
                          const isCurrentPlan = sub?.plan?.id === plan.id;
                          const savings = getAnnualSavings(plan);

                          return (
                            <PricingCard
                              key={plan.id}
                              plan={plan}
                              billingCycle={billingCycle}
                              isCurrentPlan={isCurrentPlan}
                              isProcessing={subscribing === plan.id}
                              onSubscribe={handleSubscribe}
                              variant="compact"
                              annualSavings={savings}
                              ctaLabel={
                                hasActiveSubscription
                                  ? "Switch Plan"
                                  : "Subscribe Now"
                              }
                              currentPlanCtaLabel="Current Plan"
                            />
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <Crown className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
                          Coming Soon
                        </h3>
                        <p className="text-gray-500">
                          Premium subscriptions will be available soon. Stay
                          tuned!
                        </p>
                      </div>
                    )}
                  </motion.div>
                </div>

                {/* Sidebar - 1/3 width */}
                <div className="space-y-6">
                  {/* Quick Stats */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="glass-content-card p-6"
                  >
                    <h3 className="font-heading font-bold text-lg text-zh-headline mb-4">
                      Account Summary
                    </h3>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Member Since</span>
                        <span className="font-medium">
                          {user?.createdAt
                            ? new Date(user.createdAt).toLocaleDateString(
                                "en-US",
                                {
                                  month: "short",
                                  year: "numeric",
                                }
                              )
                            : "N/A"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Total Purchases</span>
                        <span className="font-medium">{purchases.length}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Discount Rate</span>
                        <span className="font-medium text-green-600">
                          {subData?.discountPercent || 0}%
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Recent Payments */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="glass-content-card p-6"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-heading font-bold text-lg text-zh-headline">
                        Payment History
                      </h3>
                      <Receipt className="w-5 h-5 text-gray-400" />
                    </div>

                    {purchases.length === 0 ? (
                      <div className="text-center py-6">
                        <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                        <p className="text-sm text-gray-500">No payments yet</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {purchases.slice(0, 5).map((purchase) => (
                          <div
                            key={purchase.id}
                            className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                          >
                            <div>
                              <p className="font-medium text-sm line-clamp-1">
                                {purchase.productName}
                              </p>
                              <p className="text-xs text-gray-500">
                                {new Date(
                                  purchase.purchasedAt
                                ).toLocaleDateString()}
                              </p>
                            </div>
                            <span className="font-semibold text-zh-headline">
                              ${purchase.price.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {purchases.length > 5 && (
                      <Link href="/account/orders" className="block mt-4">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-zh-primary"
                        >
                          View All Orders
                        </Button>
                      </Link>
                    )}
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
