"use client";

import { useState, useEffect, useCallback } from "react";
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
  Zap,
} from "lucide-react";
import { toast } from "sonner";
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

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  price: number;
  billingInterval: "month" | "year";
  discountPercent: number;
  features: string[];
  isPopular: boolean;
  paddlePriceId: string | null;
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

interface SubscriptionData {
  isSubscriber: boolean;
  subscription: Subscription | null;
  discountPercent: number;
}

export function SubscriptionTab() {
  const { user } = useUser();
  const { openCheckout } = usePaddle();
  const [loading, setLoading] = useState(true);
  const [subData, setSubData] = useState<SubscriptionData | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [subRes, plansRes] = await Promise.all([
        fetch("/api/subscription"),
        fetch("/api/subscription/plans"),
      ]);

      if (subRes.ok) {
        const data = await subRes.json();
        setSubData(data);
      }

      if (plansRes.ok) {
        const data = await plansRes.json();
        setPlans(data.plans || []);
      }
    } catch (error) {
      console.error("Failed to fetch subscription data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSubscribe = (plan: SubscriptionPlan) => {
    if (!plan.paddlePriceId) {
      toast.error("This plan is not configured yet. Please contact support.");
      return;
    }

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
        successUrl: `${window.location.origin}/account?tab=subscription&success=true`,
      },
    });
  };

  const handleAction = async (action: "cancel" | "pause" | "resume") => {
    setActionLoading(action);
    try {
      const res = await fetch(`/api/subscription/${action}`, {
        method: "POST",
      });

      if (res.ok) {
        await fetchData(); // Refresh data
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

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-12 border-gray-300 border">
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin mb-4" />
          <p className="text-gray-500">Loading subscription...</p>
        </div>
      </div>
    );
  }

  // User has an active subscription
  if (subData?.isSubscriber && subData.subscription) {
    const sub = subData.subscription;
    const plan = sub.plan;

    return (
      <div className="bg-white rounded-xl p-6 border-gray-300 border space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-bold text-xl">Premium Membership</h2>
          <Badge
            className={`${
              sub.status === "active"
                ? "bg-green-100 text-green-700"
                : sub.status === "past_due"
                  ? "bg-yellow-100 text-yellow-700"
                  : sub.status === "paused"
                    ? "bg-blue-100 text-blue-700"
                    : "bg-gray-100 text-gray-700"
            } border-0 font-semibold px-3 py-1`}
          >
            {sub.status === "active" && sub.cancelAtPeriodEnd
              ? "Cancelling"
              : sub.status.charAt(0).toUpperCase() + sub.status.slice(1)}
          </Badge>
        </div>

        {/* Grace Period Warning */}
        {sub.status === "past_due" && sub.gracePeriodEndsAt && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-yellow-800">Payment Failed</p>
              <p className="text-sm text-yellow-700">
                Your subscription will be cancelled on{" "}
                {new Date(sub.gracePeriodEndsAt).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}{" "}
                unless you update your payment method.
              </p>
              <Button
                className="mt-3 bg-yellow-600 hover:bg-yellow-700 text-white text-sm"
                size="sm"
              >
                Update Payment Method
              </Button>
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
                {new Date(sub.currentPeriodEnd).toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
                . You&apos;ll lose access to premium features after this date.
              </p>
            </div>
          </div>
        )}

        {/* Plan Details */}
        <div className="bg-linear-to-br from-zh-primary/5 to-purple-600/5 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Crown className="w-8 h-8 text-[#F5A623]" />
            <div>
              <h3 className="font-heading font-bold text-lg">
                {plan?.name || "Premium Plan"}
              </h3>
              <p className="text-sm text-gray-600">
                ${plan?.price || 9.99}/{plan?.billingInterval || "month"}
              </p>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 mb-6">
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <CreditCard className="w-4 h-4 text-zh-primary" />
              <span>{subData.discountPercent}% discount on all purchases</span>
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

          <div className="grid grid-cols-2 gap-3">
            {(plan?.features || []).slice(0, 4).map((feature, i) => (
              <div
                key={i}
                className="flex items-center gap-2 text-sm text-gray-700"
              >
                <Check className="w-4 h-4 text-green-500" />
                <span>{feature}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 pt-4 border-t">
          {sub.status === "active" && !sub.cancelAtPeriodEnd && (
            <>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="text-gray-600">
                    <Pause className="w-4 h-4 mr-2" />
                    Pause Subscription
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Pause Subscription?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Your subscription will be paused at the end of your
                      current billing period. You can resume anytime.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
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
                    <AlertDialogTitle>Cancel Subscription?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Your subscription will be cancelled at the end of your
                      current billing period. You&apos;ll lose access to premium
                      features including your {subData.discountPercent}%
                      discount.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Keep Subscription</AlertDialogCancel>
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
    );
  }

  // User doesn't have a subscription - show plans
  return (
    <div className="bg-white rounded-xl p-6 border-gray-300 border">
      <h2 className="font-heading font-bold text-xl mb-2">
        Premium Membership
      </h2>
      <p className="text-gray-600 mb-8">
        Unlock exclusive benefits with a Premium subscription
      </p>

      <div className="grid md:grid-cols-2 gap-6">
        {plans.map((plan) => (
          <div
            key={plan.id}
            className={`relative rounded-xl border-2 p-6 ${
              plan.isPopular
                ? "border-zh-primary bg-linear-to-br from-zh-primary/5 to-purple-600/5"
                : "border-gray-200"
            }`}
          >
            {plan.isPopular && (
              <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-zh-primary text-white font-semibold">
                Best Value
              </Badge>
            )}

            <div className="text-center mb-6">
              <Crown
                className={`w-10 h-10 mx-auto mb-3 ${plan.isPopular ? "text-[#F5A623]" : "text-gray-400"}`}
              />
              <h3 className="font-heading font-bold text-xl">{plan.name}</h3>
              <div className="mt-2">
                <span className="text-3xl font-bold">${plan.price}</span>
                <span className="text-gray-500">/{plan.billingInterval}</span>
              </div>
              {plan.billingInterval === "year" && (
                <p className="text-sm text-green-600 font-medium mt-1">
                  Save 33% vs monthly
                </p>
              )}
            </div>

            <ul className="space-y-3 mb-6">
              {plan.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <Button
              onClick={() => handleSubscribe(plan)}
              className={`w-full ${
                plan.isPopular
                  ? "bg-zh-primary hover:bg-purple-600 text-white"
                  : "bg-gray-900 hover:bg-gray-800 text-white"
              }`}
            >
              <Zap className="w-4 h-4 mr-2" />
              Subscribe Now
            </Button>
          </div>
        ))}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12">
          <Crown className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
            Coming Soon
          </h3>
          <p className="text-gray-500">
            Premium subscriptions will be available soon. Stay tuned!
          </p>
        </div>
      )}
    </div>
  );
}

export default SubscriptionTab;
