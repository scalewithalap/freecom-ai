"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Check, X, Crown, Zap, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { usePaddle } from "@/components/providers/paddle-provider";
import { useUser } from "@clerk/nextjs";
import { staggerContainer, cardReveal } from "./AnimationVariants";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPrice } from "@/lib/currency";

interface Plan {
  id: string;
  name: string;
  slug: string;
  price: number;
  billingInterval: "month" | "year";
  discountPercent: number;
  features: string[];
  isPopular: boolean;
  paddlePriceId?: string;
}

export function PricingSection() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const { openCheckout } = usePaddle();
  const { user, isSignedIn } = useUser();
  const currency = useCurrency();

  useEffect(() => {
    setIsMounted(true);
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const res = await fetch("/api/subscription/plans");
      if (res.ok) {
        const data = await res.json();
        if (data.plans) {
          setPlans(data.plans);
        }
      }
    } catch (error) {
      console.error("Error fetching plans:", error);
    } finally {
      setLoading(false);
    }
  };

  const monthlyPlan = plans.find((p) => p.billingInterval === "month");
  const yearlyPlan = plans.find((p) => p.billingInterval === "year");
  const currentPlan = billingCycle === "monthly" ? monthlyPlan : yearlyPlan;

  const yearlySavings =
    monthlyPlan && yearlyPlan ? monthlyPlan.price * 12 - yearlyPlan.price : 40;

  const handleSubscribe = async (plan: Plan) => {
    if (!isSignedIn) {
      window.location.href = "/login?redirect_url=/pricing";
      return;
    }

    if (!plan.paddlePriceId) {
      return;
    }

    setSubscribing(true);
    try {
      openCheckout({
        items: [{ priceId: plan.paddlePriceId, quantity: 1 }],
        customData: {
          clerk_id: user?.id || "",
          subscription_plan: plan.slug,
        },
        settings: {
          displayMode: "overlay",
          theme: "light",
          successUrl: `${window.location.origin}/account?tab=subscription&success=true`,
        },
      });
    } catch (error) {
      console.error("Checkout error:", error);
    }
    setSubscribing(false);
  };

  const freeFeatures = [
    { text: "Access to all products", included: true },
    { text: "Standard customer support", included: true },
    { text: "Keep purchases forever", included: true },
    { text: "10% discount on purchases", included: false },
    { text: "Premium-only products", included: false },
    { text: "Early access to releases", included: false },
  ];

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section
      className="py-20 md:py-28 section-light-gradient"
      aria-label="Pricing plans"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-12"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-600/10 text-purple-600 text-sm font-semibold mb-4">
            <Crown className="w-4 h-4" />
            Simple Pricing
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-us-headline mb-6">
            Choose Your Path to
            <br />
            <span className="gradient-text">Success</span>
          </h2>
          <p className="text-lg text-(--us-body)/70">
            Start free or unlock premium benefits with a subscription. Cancel
            anytime.
          </p>

          {/* Billing Toggle */}
          <div className="inline-flex items-center bg-gray-100 rounded-full p-1 mt-8">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                billingCycle === "monthly"
                  ? "bg-white text-us-headline shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Monthly
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                billingCycle === "yearly"
                  ? "bg-white text-us-headline shadow-sm"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              Yearly
              <Badge className="bg-green-500 text-white border-0 text-xs">
                Save {formatPrice(yearlySavings, currency)}
              </Badge>
            </button>
          </div>
        </motion.div>

        {/* Pricing Cards */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
          </div>
        ) : (
          <motion.div
            className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {/* Free Tier */}
            <motion.div
              variants={cardReveal}
              className="glass-card-strong rounded-3xl overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                    <Zap className="w-6 h-6 text-gray-600" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-xl text-us-headline">
                      Free
                    </h3>
                    <p className="text-sm text-gray-500">
                      No subscription needed
                    </p>
                  </div>
                </div>

                <div className="flex items-baseline gap-2 mb-6">
                  <span className="font-heading text-5xl font-bold text-us-headline">
                    {formatPrice(0, currency)}
                  </span>
                  <span className="text-gray-500">/forever</span>
                </div>

                <Link href="/shop">
                  <Button
                    variant="outline"
                    className="w-full border-gray-300 text-us-headline hover:bg-gray-50 font-bold text-lg py-6 rounded-xl mb-6"
                  >
                    Browse Products
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>

                <ul className="space-y-4">
                  {freeFeatures.map((feature, i) => (
                    <li key={i} className="flex items-center gap-3">
                      {feature.included ? (
                        <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 text-green-600" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 bg-gray-100 rounded-full flex items-center justify-center shrink-0">
                          <X className="w-3 h-3 text-gray-400" />
                        </div>
                      )}
                      <span
                        className={
                          feature.included ? "text-gray-700" : "text-gray-400"
                        }
                      >
                        {feature.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>

            {/* Premium Tier */}
            {currentPlan ? (
              <motion.div
                variants={cardReveal}
                className="glass-card-strong rounded-3xl overflow-hidden relative border-2 border-purple-600 shadow-xl"
              >
                {/* Popular Badge */}
                <div className="absolute top-0 right-0 bg-purple-600 text-white text-sm font-bold px-6 py-2 rounded-bl-2xl">
                  BEST VALUE
                </div>

                <div className="p-8 pt-12">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 bg-linear-to-br from-purple-600 to-[#9B4DFF] rounded-xl flex items-center justify-center">
                      <Crown className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-xl text-us-headline">
                        Premium
                      </h3>
                      <p className="text-sm text-gray-500">
                        {billingCycle === "yearly"
                          ? "Billed annually"
                          : "Billed monthly"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="font-heading text-5xl font-bold text-us-headline">
                      {formatPrice(currentPlan.price, currency)}
                    </span>
                    <span className="text-gray-500">
                      /{billingCycle === "yearly" ? "year" : "month"}
                    </span>
                  </div>

                  {billingCycle === "yearly" && monthlyPlan && (
                    <p className="text-green-600 text-sm font-medium mb-4">
                      💰 Save {formatPrice(yearlySavings, currency)}/year vs
                      monthly
                    </p>
                  )}
                  {billingCycle === "monthly" && (
                    <p className="text-gray-500 text-sm mb-4">
                      Switch to yearly and save{" "}
                      {formatPrice(yearlySavings, currency)}
                    </p>
                  )}

                  <Button
                    onClick={() => handleSubscribe(currentPlan)}
                    disabled={subscribing}
                    className="w-full bg-us-primary hover:bg-purple-600 text-white font-bold text-lg py-6 rounded-xl mb-6"
                  >
                    {subscribing ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        Get Premium Access
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </>
                    )}
                  </Button>

                  <ul className="space-y-4">
                    {[
                      { text: "Everything in Free, plus:", highlight: true },
                      {
                        text: `${currentPlan.discountPercent}% off all products`,
                      },
                      { text: "Access to premium-only products" },
                      { text: "Early access to new releases" },
                      { text: "Priority customer support" },
                      { text: "Cancel anytime" },
                    ].map((feature, i) => (
                      <li key={i} className="flex items-center gap-3">
                        <div
                          className={`w-5 h-5 ${
                            feature.highlight ? "bg-purple-600" : "bg-green-100"
                          } rounded-full flex items-center justify-center shrink-0`}
                        >
                          <Check
                            className={`w-3 h-3 ${
                              feature.highlight
                                ? "text-white"
                                : "text-green-600"
                            }`}
                          />
                        </div>
                        <span
                          className={
                            feature.highlight
                              ? "font-semibold text-purple-600"
                              : "text-gray-700"
                          }
                        >
                          {feature.text}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            ) : (
              <div className="glass-card-strong rounded-3xl p-8 flex items-center justify-center">
                <p className="text-gray-500">Premium plan unavailable</p>
              </div>
            )}
          </motion.div>
        )}

        {/* View Pricing Page CTA */}
        <motion.div
          className="text-center mt-12"
          initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.3 }}
        >
          <Link
            href="/pricing"
            className="text-purple-600 hover:text-us-primary font-semibold inline-flex items-center gap-2 transition-colors"
          >
            View full pricing details
            <ArrowRight className="w-4 h-4" />
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
