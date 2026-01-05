"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Crown,
  Zap,
  ArrowRight,
  Loader2,
  Sparkles,
  Brain,
  Percent,
  Gift,
  PackagePlus,
  Flame,
  Bot,
  DollarSign,
  UserStar,
  TicketPercent,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { usePaddle } from "@/components/providers/paddle-provider";
import { useUser } from "@clerk/nextjs";
import {
  HeroOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";
import { FAQSection } from "@/components/faq/FAQSection";

interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  billingInterval: "month" | "year";
  tierSlug: string;
  monthlyCredits: number;
  storeDiscountPercent: number;
  hasPrioritySupport: boolean;
  hasEarlyAccess: boolean;
  hasExclusiveAccess: boolean;
  hasPremiumProducts: boolean;
  isPopular: boolean;
  features: string[];
  paddlePriceId: string | null;
}

interface CreditPack {
  id: string;
  name: string;
  slug: string;
  description: string;
  credits: number;
  price: number;
  isPopular: boolean;
  paddlePriceId: string | null;
}

const TIER_CONFIG: Record<
  string,
  {
    icon: typeof Zap;
    gradient: string;
    bgLight: string;
    textColor: string;
    borderColor: string;
  }
> = {
  starter: {
    icon: Zap,
    gradient: "from-[#CB0000] to-[#CB0000]",
    bgLight: "bg-[#CB0000]/5",
    textColor: "text-[#CB0000]",
    borderColor: "border-[#CB0000]/20",
  },
  pro: {
    icon: Sparkles,
    gradient: "from-[#9810fa] to-[#CB0000]",
    bgLight: "bg-[#9810fa]/5",
    textColor: "text-[#9810fa]",
    borderColor: "border-[#9810fa]/20",
  },
  elite: {
    icon: Crown,
    gradient: "from-[#CB0000] to-[#CB0000]",
    bgLight: "bg-[#CB0000]/5",
    textColor: "text-[#CB0000]",
    borderColor: "border-[#CB0000]/20",
  },
};

interface AIFeature {
  id: string;
  feature_key: string;
  name: string;
  credits_per_use: number;
  is_active: boolean;
}

function PricingPageContent() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [creditPacks, setCreditPacks] = useState<CreditPack[]>([]);
  const [aiFeatures, setAiFeatures] = useState<AIFeature[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);
  const [affiliateCode, setAffiliateCode] = useState<string>("");
  const { openCheckout } = usePaddle();
  const { user, isSignedIn } = useUser();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  // Fetch subscription plans, credit packs, and AI features
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch unified subscription plans
        const plansRes = await fetch("/api/subscription/plans?ai=true");
        if (plansRes.ok) {
          const data = await plansRes.json();
          setPlans(data.plans || []);
        }

        // Fetch credit packs
        const packsRes = await fetch("/api/credits/topup");
        if (packsRes.ok) {
          const data = await packsRes.json();
          setCreditPacks(data.packs || []);
        }

        // Fetch AI features for dynamic listing
        const featuresRes = await fetch("/api/ai/features");
        if (featuresRes.ok) {
          const data = await featuresRes.json();
          setAiFeatures(data.features || []);
        }
      } catch (error) {
        console.error("Error fetching pricing data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Fetch affiliate referral code from cookie (for commission tracking)
  useEffect(() => {
    const fetchAffiliateCode = async () => {
      try {
        const res = await fetch("/api/affiliate/track");
        if (res.ok) {
          const data = await res.json();
          if (data.referralCode) {
            setAffiliateCode(data.referralCode);
          }
        }
      } catch {
        // Ignore errors - affiliate tracking is optional
      }
    };
    fetchAffiliateCode();
  }, []);

  // Filter plans by billing interval
  const filteredPlans = plans.filter(
    (p) => p.billingInterval === (billingCycle === "monthly" ? "month" : "year")
  );

  // Calculate annual savings in dollars
  const getAnnualSavings = (tierSlug: string) => {
    const monthly = plans.find(
      (p) => p.tierSlug === tierSlug && p.billingInterval === "month"
    );
    const annual = plans.find(
      (p) => p.tierSlug === tierSlug && p.billingInterval === "year"
    );
    if (monthly && annual) {
      return monthly.price * 12 - annual.price;
    }
    return 0;
  };

  // Get core features for a plan
  const getCoreFeatures = (plan: SubscriptionPlan) => {
    const baseFeatures = [
      {
        icon: Bot,
        label: `${plan.monthlyCredits} AI credits/month`,
      },
      {
        icon: Percent,
        label: `Extra ${plan.storeDiscountPercent}% Discount on Purchases`,
      },
    ];

    // Add dynamic AI tools from Supabase (exclude support_chat - available for everyone)
    const aiToolFeatures = aiFeatures
      .filter((feature) => feature.feature_key !== "support_chat")
      .map((feature) => ({
        icon: Sparkles,
        label: `Access to ${feature.name}`,
      }));

    const additionalFeatures = [
      {
        icon: Flame,
        label: `Unlock premium products & bundles`,
      },
      {
        icon: PackagePlus,
        label: `Early access to new releases`,
      },
      {
        icon: UserStar,
        label: `Priority customer support`,
      },
    ];

    return [...baseFeatures, ...aiToolFeatures, ...additionalFeatures];
  };

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!isSignedIn) {
      window.location.href = "/sign-in?redirect=/pricing";
      return;
    }

    if (!plan.paddlePriceId) {
      toast.error("Subscription not configured. Please contact support.");
      return;
    }

    setSubscribing(plan.id);
    try {
      openCheckout({
        items: [{ priceId: plan.paddlePriceId, quantity: 1 }],
        customData: {
          clerk_id: user?.id || "",
          subscription_plan: plan.slug,
          affiliate_code: affiliateCode,
        },
        settings: {
          displayMode: "overlay",
          theme: "light",
          successUrl: `${window.location.origin}/account?tab=subscription&success=true`,
        },
      });
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Failed to start checkout");
    } finally {
      setSubscribing(null);
    }
  };

  const handleBuyCreditPack = async (pack: CreditPack) => {
    if (!isSignedIn) {
      window.location.href = "/sign-in?redirect=/pricing";
      return;
    }

    if (!pack.paddlePriceId) {
      toast.error("Credit pack not configured. Please contact support.");
      return;
    }

    try {
      openCheckout({
        items: [{ priceId: pack.paddlePriceId, quantity: 1 }],
        customData: {
          clerk_id: user?.id,
          credit_pack_slug: pack.slug,
        },
        settings: {
          displayMode: "overlay",
          theme: "light",
          successUrl: `${window.location.origin}/account?credits=added`,
        },
      });
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Failed to start checkout");
    }
  };

  return (
    <>
      <Header />
      <main className="pt-25 pb-10 min-h-screen glass-page-section">
        {/* Gradient Orbs Background */}
        <HeroOrbs />
        {/* Page Header */}
        <div className="relative z-10 glass-hero-section px-4 sm:px-6 py-2">
          <motion.div
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="glass-content-card w-[95%] mx-4 sm:mx-6 lg:mx-8 mt-4 mb-4 rounded-2xl max-w-[1440px] xl:mx-auto">
              <div className="p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                        <DollarSign className="w-5 h-5 text-[#CB0000]" />
                      </div>
                      <h1 className="font-heading gradient-text text-3xl md:text-4xl pb-0.5 font-bold">
                        Simple & Transparent Pricing
                      </h1>
                    </div>
                    <p className="text-[#1a1a1a]/70 max-w-[75%] text-lg">
                      AI-powered tools, exclusive store discounts, and premium
                      content — all in one subscription. Choose the plan that
                      helps you grow & be the best.
                    </p>
                  </div>
                  {/* Billing Toggle */}
                  <div className="inline-flex items-center gap-2 p-1 bg-gray-100 rounded-full w-full max-w-fit">
                    <button
                      onClick={() => setBillingCycle("monthly")}
                      className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                        billingCycle === "monthly"
                          ? "bg-white text-gray-900 shadow-sm font-semibold"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Monthly
                    </button>
                    <button
                      onClick={() => setBillingCycle("yearly")}
                      className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                        billingCycle === "yearly"
                          ? "bg-white text-gray-900 shadow-sm font-semibold"
                          : "text-gray-600 hover:text-gray-900"
                      }`}
                    >
                      Yearly
                      <span className="px-2.5 py-1 bg-[#CB0000] text-white text-xs rounded-full">
                        Save 20%
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Pricing Cards */}
        <section className="max-w-[1440px] mx-auto w-[95%] px-5 pt-8 pb-4">
          <div className="container mx-auto">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-10 h-10 text-purple-600 animate-spin" />
              </div>
            ) : filteredPlans.length === 0 ? (
              <div className="text-center py-20">
                <p className="text-gray-500">
                  No plans available. Please check back later.
                </p>
              </div>
            ) : (
              <motion.div
                key={billingCycle}
                variants={shouldAnimate ? staggerContainer : undefined}
                initial="hidden"
                animate="visible"
                className="grid md:grid-cols-3 gap-10 mx-auto max-w-[92%]"
              >
                {filteredPlans.map((plan, index) => {
                  const config =
                    TIER_CONFIG[plan.tierSlug] || TIER_CONFIG.starter;
                  const coreFeatures = getCoreFeatures(plan);
                  const Icon = config.icon;
                  const savings = getAnnualSavings(plan.tierSlug);
                  const monthlyPrice =
                    billingCycle === "yearly"
                      ? Math.round(plan.price / 12)
                      : plan.price;
                  const isMiddleCard = index === 1;

                  return (
                    <motion.div
                      key={plan.id}
                      variants={shouldAnimate ? cardReveal : undefined}
                      className={`relative bg-white rounded-2xl border-2 overflow-hidden transition-all hover:shadow-xl ${
                        plan.isPopular || isMiddleCard
                          ? "border-purple-400 shadow-lg ring-2 ring-purple-100"
                          : "border-gray-200"
                      } ${isMiddleCard ? "-mt-8 mb-8" : ""}`}
                    >
                      {/* Popular Badge */}
                      {plan.isPopular && (
                        <div className="absolute top-0 right-0 px-4 py-1 bg-linear-to-r from-purple-600 to-pink-500 text-white text-xs font-bold rounded-bl-xl">
                          MOST POPULAR
                        </div>
                      )}

                      {/* Header */}
                      <div className={`p-6 ${config.bgLight}`}>
                        <div className="flex items-center gap-3 mb-4">
                          <div
                            className={`w-12 h-12 rounded-xl bg-linear-to-br ${config.gradient} flex items-center justify-center text-white`}
                          >
                            <Icon className="w-6 h-6" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="text-2xl font-bold text-gray-900">
                                {plan.name}
                              </h3>
                              {billingCycle === "yearly" && savings > 0 && (
                                <p className="flex items-center text-md px-2.5 py-1 bg-[#CB0000]/50 text-black text-xs font-bold rounded-full">
                                  <TicketPercent className="w-5 h-5 mr-1" />
                                  <span>Save ${savings.toFixed(0)}/year</span>
                                </p>
                              )}
                            </div>
                            <p className="text-sm text-gray-600">
                              {plan.description}
                            </p>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="mb-4 pt-1.5">
                          <div className="flex items-baseline gap-1">
                            <span className="text-5xl font-black text-gray-900">
                              ${monthlyPrice}
                            </span>
                            <span className="text-gray-600 font-medium">
                              /month
                            </span>
                          </div>
                          {billingCycle === "yearly" && (
                            <p className="text-lg text-gray-600 mt-1.5">
                              Billed at ${plan.price}/year
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Benefits Highlights */}
                      <div className="p-6 border-t border-gray-100">
                        {/* Core Features with Icons */}
                        <div className="space-y-4">
                          {coreFeatures.map((feature, i) => {
                            const Icon = feature.icon;
                            return (
                              <div
                                key={i}
                                className="pb-4 flex items-center gap-3 text-sm border-b border-gray-200"
                              >
                                <div
                                  className={`w-10 h-10 rounded-lg ${config.bgLight} flex items-center justify-center`}
                                >
                                  <Icon
                                    className={`w-5 h-5 ${config.textColor}`}
                                  />
                                </div>
                                <span className="font-semibold text-gray-800 text-[16px]">
                                  {feature.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* CTA Button */}
                        <Button
                          onClick={() => handleSubscribe(plan)}
                          disabled={subscribing === plan.id}
                          className={`w-full h-12 font-semibold text-white bg-linear-to-r ${config.gradient} hover:opacity-90 transition-opacity`}
                        >
                          {subscribing === plan.id ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              Get Started
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </>
                          )}
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </motion.div>
            )}
          </div>
        </section>

        {/* Credit Packs Section */}
        {creditPacks.length > 0 && (
          <section className="py-16 bg-gray-50">
            <div className="container mx-auto px-4">
              <motion.div
                initial={shouldAnimate ? { opacity: 0 } : undefined}
                whileInView={shouldAnimate ? { opacity: 1 } : undefined}
                viewport={{ once: true }}
                className="text-center mb-10"
              >
                <h2 className="text-3xl font-bold mb-4">
                  Need More AI Credits?
                </h2>
                <p className="text-gray-600 max-w-xl mx-auto">
                  Top up your account with credit packs. Perfect for heavy users
                  or one-time projects.
                </p>
              </motion.div>

              <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
                {creditPacks.map((pack) => (
                  <div
                    key={pack.id}
                    className={`bg-white rounded-xl p-6 border-2 transition-all hover:shadow-lg ${
                      pack.isPopular
                        ? "border-purple-400 ring-2 ring-purple-100"
                        : "border-gray-200"
                    }`}
                  >
                    {pack.isPopular && (
                      <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-full mb-4">
                        BEST VALUE
                      </span>
                    )}
                    <h3 className="text-xl font-bold mb-1">{pack.name}</h3>
                    <p className="text-sm text-gray-500 mb-4">
                      {pack.description}
                    </p>
                    <div className="flex items-baseline gap-2 mb-4">
                      <span className="text-3xl font-bold">${pack.price}</span>
                      <span className="text-gray-500">
                        for {pack.credits} credits
                      </span>
                    </div>
                    <p className="text-sm text-green-600 font-medium mb-4">
                      ${(pack.price / pack.credits).toFixed(2)}/credit
                    </p>
                    <Button
                      onClick={() => handleBuyCreditPack(pack)}
                      variant="outline"
                      className="w-full font-medium"
                    >
                      <Gift className="w-4 h-4 mr-2" />
                      Buy Credits
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQ Section */}
        <section className="py-16">
          <div className="container mx-auto px-4 max-w-3xl">
            <FAQSection
              category="billing"
              title="Frequently Asked Questions"
              variant="compact"
              showViewAll={true}
            />
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}

export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-10 h-10 text-purple-600 animate-spin" />
        </div>
      }
    >
      <PricingPageContent />
    </Suspense>
  );
}
