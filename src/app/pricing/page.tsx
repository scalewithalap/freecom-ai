"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  X,
  Crown,
  Zap,
  Shield,
  Star,
  ArrowRight,
  Loader2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Brain,
  PenTool,
  FileSearch,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { usePaddle } from "@/components/providers/paddle-provider";
import { useUser } from "@clerk/nextjs";
import {
  HeroOrbs,
  MinimalOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";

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

interface AISubscriptionPlan {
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

const TIER_CONFIG = {
  starter: {
    icon: Zap,
    color: "from-blue-500 to-cyan-500",
    badge: "bg-blue-100 text-blue-700",
  },
  pro: {
    icon: Crown,
    color: "from-purple-500 to-pink-500",
    badge: "bg-purple-100 text-purple-700",
  },
  elite: {
    icon: Star,
    color: "from-amber-500 to-orange-500",
    badge: "bg-amber-100 text-amber-700",
  },
};

// Inner component that uses useSearchParams
function PricingContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<"premium" | "ai">(
    tabParam === "ai" ? "ai" : "premium"
  );
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [plans, setPlans] = useState<Plan[]>([]);
  const [aiPlans, setAiPlans] = useState<AISubscriptionPlan[]>([]);
  const [creditPacks, setCreditPacks] = useState<CreditPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const { openCheckout } = usePaddle();
  const { user, isSignedIn } = useUser();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  // Fetch all pricing data
  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch premium subscription plans
        const premiumRes = await fetch("/api/subscription/plans");
        if (premiumRes.ok) {
          const data = await premiumRes.json();
          setPlans(data.plans || []);
        }

        // Fetch AI subscription plans
        const aiRes = await fetch("/api/subscription/plans?ai=true");
        if (aiRes.ok) {
          const data = await aiRes.json();
          setAiPlans(data.plans || []);
        }

        // Fetch credit packs
        const packsRes = await fetch("/api/credits/topup");
        if (packsRes.ok) {
          const data = await packsRes.json();
          setCreditPacks(data.packs || []);
        }
      } catch (error) {
        console.error("Error fetching pricing data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const monthlyPlan = plans.find((p) => p.billingInterval === "month");
  const yearlyPlan = plans.find((p) => p.billingInterval === "year");
  const currentPlan = billingCycle === "monthly" ? monthlyPlan : yearlyPlan;

  const yearlySavings =
    monthlyPlan && yearlyPlan
      ? (monthlyPlan.price * 12 - yearlyPlan.price).toFixed(0)
      : "40";

  // AI plans filtered by billing interval
  const filteredAiPlans = aiPlans.filter(
    (p) => p.billingInterval === (billingCycle === "monthly" ? "month" : "year")
  );

  const getAnnualSavings = (tierSlug: string) => {
    const monthly = aiPlans.find(
      (p) => p.tierSlug === tierSlug && p.billingInterval === "month"
    );
    const annual = aiPlans.find(
      (p) => p.tierSlug === tierSlug && p.billingInterval === "year"
    );
    if (monthly && annual) {
      return monthly.price * 12 - annual.price;
    }
    return 0;
  };

  const handleSubscribe = async (plan: Plan | AISubscriptionPlan) => {
    if (!isSignedIn) {
      window.location.href = "/sign-in?redirect=/pricing";
      return;
    }

    if (!plan.paddlePriceId) {
      toast.error("Subscription not configured. Please contact support.");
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
      toast.error("Failed to open checkout. Please try again.");
    }
    setSubscribing(false);
  };

  // Premium features comparison
  const premiumFeatures = [
    { name: "Access to all products", free: true, premium: true },
    { name: "10% discount on all purchases", free: false, premium: true },
    { name: "Exclusive premium-only products", free: false, premium: true },
    { name: "Early access to new releases", free: false, premium: true },
    { name: "Priority customer support", free: false, premium: true },
    { name: "Member-only community access", free: false, premium: true },
  ];

  // Testimonials
  const testimonials = [
    {
      name: "Alex Chen",
      role: "Founder, TechScale",
      content:
        "The 10% discount on every purchase has already paid for my yearly subscription twice over. Plus the exclusive templates are game-changers.",
      avatar: "AC",
    },
    {
      name: "Sarah Miller",
      role: "Solo Entrepreneur",
      content:
        "I was skeptical at first, but the premium-only products alone are worth it. The community is incredibly supportive too.",
      avatar: "SM",
    },
    {
      name: "Marcus Johnson",
      role: "Agency Owner",
      content:
        "The AI tools are insane! Generated a week's worth of content in 2 hours. Priority support is the real MVP.",
      avatar: "MJ",
    },
  ];

  // FAQ
  const faqs = [
    {
      question: "Can I cancel my subscription anytime?",
      answer:
        "Absolutely! You can cancel your subscription at any time from your account page. You'll continue to have access until the end of your billing period.",
    },
    {
      question: "Do I keep my purchases if I cancel?",
      answer:
        "Yes! Any products you've purchased (with or without the subscriber discount) are yours to keep forever. Cancelling only removes access to subscriber-exclusive benefits.",
    },
    {
      question: "What are AI credits?",
      answer:
        "Each AI generation (content creation, chat message, document analysis) uses 1 credit. Monthly credits reset at the start of each billing cycle.",
    },
    {
      question: "Do unused credits roll over?",
      answer:
        "Monthly subscription credits reset each billing cycle. However, top-up credits never expire and roll over indefinitely.",
    },
    {
      question: "Can I switch between monthly and yearly?",
      answer:
        "Yes! You can switch plans at any time. If you upgrade to yearly, we'll prorate your remaining monthly balance.",
    },
  ];

  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        {/* Hero Section */}
        <section className="glass-hero-section py-20 relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 glass-card px-4 py-2 rounded-full mb-6">
                <Crown className="w-4 h-4 text-[#F5A623]" />
                <span className="text-[#070707] text-sm font-medium">
                  Zero Headache Premium & AI Studio
                </span>
              </div>
              <h1 className="font-heading text-4xl md:text-6xl font-bold text-[#070707] mb-6">
                Unlock Your
                <br />
                <span className="gradient-text">Full Potential</span>
              </h1>
              <p className="text-xl text-[#1a1a1a]/70 max-w-2xl mx-auto mb-8">
                Get exclusive access, lifetime discounts, AI-powered tools, and
                premium-only products. Choose the plan that fits your growth.
              </p>

              {/* Tab Selector */}
              <div className="inline-flex items-center glass-card rounded-full p-1 mb-6">
                <button
                  onClick={() => setActiveTab("premium")}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                    activeTab === "premium"
                      ? "bg-[#070707] text-white"
                      : "text-[#1a1a1a]/70 hover:text-[#070707]"
                  }`}
                >
                  <Crown className="w-4 h-4" />
                  Store Premium
                </button>
                <button
                  onClick={() => setActiveTab("ai")}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                    activeTab === "ai"
                      ? "bg-[#070707] text-white"
                      : "text-[#1a1a1a]/70 hover:text-[#070707]"
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  AI Studio
                </button>
              </div>

              {/* Billing Toggle */}
              <div className="inline-flex items-center glass-card rounded-full p-1">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    billingCycle === "monthly"
                      ? "bg-[#070707] text-white"
                      : "text-[#1a1a1a]/70 hover:text-[#070707]"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                    billingCycle === "yearly"
                      ? "bg-[#070707] text-white"
                      : "text-[#1a1a1a]/70 hover:text-[#070707]"
                  }`}
                >
                  Yearly
                  <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                    Save 20%
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="py-16 glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-6xl mx-auto px-4">
            {loading ? (
              <div className="flex justify-center py-16">
                <div className="glass-content-card p-12">
                  <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin mx-auto" />
                  <p className="text-[#1a1a1a]/60 mt-4">Loading plans...</p>
                </div>
              </div>
            ) : activeTab === "premium" ? (
              /* Premium Plans */
              <motion.div
                className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto"
                initial={shouldAnimate ? "hidden" : undefined}
                animate={shouldAnimate ? "visible" : undefined}
                variants={staggerContainer}
              >
                {/* Free Tier */}
                <motion.div
                  className="glass-content-card overflow-hidden"
                  variants={cardReveal}
                >
                  <div className="p-8">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                        <Zap className="w-6 h-6 text-gray-600" />
                      </div>
                      <div>
                        <h3 className="font-heading font-bold text-xl text-[#070707]">
                          Free
                        </h3>
                        <p className="text-sm text-gray-500">
                          No subscription needed
                        </p>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-2 mb-6">
                      <span className="font-heading text-5xl font-bold text-[#070707]">
                        $0
                      </span>
                      <span className="text-gray-500">/forever</span>
                    </div>

                    <Link href="/shop">
                      <Button
                        variant="outline"
                        className="w-full border-gray-300 text-[#070707] hover:bg-gray-50 font-bold text-lg py-6 rounded-xl mb-6"
                      >
                        Browse Products
                        <ArrowRight className="w-5 h-5 ml-2" />
                      </Button>
                    </Link>

                    <ul className="space-y-4">
                      {[
                        { text: "Access to all products", included: true },
                        { text: "Standard customer support", included: true },
                        { text: "Keep purchases forever", included: true },
                        { text: "10% discount on purchases", included: false },
                        { text: "Premium-only products", included: false },
                        { text: "AI Studio access", included: false },
                      ].map((feature, i) => (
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
                              feature.included
                                ? "text-gray-700"
                                : "text-gray-400"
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
                    className="glass-content-card overflow-hidden border-2 border-[#6900FF] relative"
                    variants={cardReveal}
                  >
                    <div className="absolute top-0 right-0 bg-[#6900FF] text-white text-sm font-bold px-6 py-2 rounded-bl-2xl">
                      BEST VALUE
                    </div>

                    <div className="p-8 pt-12">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-12 h-12 bg-linear-to-br from-[#6900FF] to-[#9B4DFF] rounded-xl flex items-center justify-center">
                          <Crown className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h3 className="font-heading font-bold text-xl text-[#070707]">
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
                        <span className="font-heading text-5xl font-bold text-[#070707]">
                          ${currentPlan.price}
                        </span>
                        <span className="text-gray-500">
                          /{billingCycle === "yearly" ? "year" : "month"}
                        </span>
                      </div>

                      {billingCycle === "yearly" && monthlyPlan && (
                        <p className="text-green-600 text-sm font-medium mb-4">
                          💰 Save ${yearlySavings}/year vs monthly
                        </p>
                      )}

                      <Button
                        onClick={() => handleSubscribe(currentPlan)}
                        disabled={subscribing}
                        className="w-full bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg py-6 rounded-xl mb-6"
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
                          {
                            text: "Everything in Free, plus:",
                            highlight: true,
                          },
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
                              className={`w-5 h-5 ${feature.highlight ? "bg-[#6900FF]" : "bg-green-100"} rounded-full flex items-center justify-center shrink-0`}
                            >
                              <Check
                                className={`w-3 h-3 ${feature.highlight ? "text-white" : "text-green-600"}`}
                              />
                            </div>
                            <span
                              className={
                                feature.highlight
                                  ? "font-semibold text-[#6900FF]"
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
                  <motion.div
                    className="glass-content-card p-8 flex items-center justify-center"
                    variants={cardReveal}
                  >
                    <p className="text-[#1a1a1a]/60">
                      Premium plan unavailable
                    </p>
                  </motion.div>
                )}
              </motion.div>
            ) : (
              /* AI Studio Plans */
              <div>
                {/* AI Features Intro */}
                <div className="text-center mb-12">
                  <div className="inline-flex items-center gap-4 justify-center flex-wrap mb-6">
                    <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 rounded-xl">
                      <PenTool className="w-5 h-5 text-blue-600" />
                      <span className="text-sm font-medium text-blue-700">
                        Content Studio
                      </span>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-purple-50 rounded-xl">
                      <Brain className="w-5 h-5 text-purple-600" />
                      <span className="text-sm font-medium text-purple-700">
                        Business Brain
                      </span>
                    </div>
                    <div className="flex items-center gap-2 px-4 py-2 bg-amber-50 rounded-xl">
                      <FileSearch className="w-5 h-5 text-amber-600" />
                      <span className="text-sm font-medium text-amber-700">
                        Document Review
                      </span>
                    </div>
                  </div>
                  <p className="text-gray-600 max-w-2xl mx-auto">
                    AI-powered tools to create content, get business advice, and
                    analyze documents—all in one platform.
                  </p>
                </div>

                {/* AI Plans Grid */}
                <motion.div
                  className="grid md:grid-cols-3 gap-8"
                  initial={shouldAnimate ? "hidden" : undefined}
                  animate={shouldAnimate ? "visible" : undefined}
                  variants={staggerContainer}
                >
                  {["starter", "pro", "elite"].map((tierSlug) => {
                    const plan = filteredAiPlans.find(
                      (p) => p.tierSlug === tierSlug
                    );
                    if (!plan) return null;

                    const config =
                      TIER_CONFIG[tierSlug as keyof typeof TIER_CONFIG];
                    const TierIcon = config.icon;
                    const savings = getAnnualSavings(tierSlug);

                    return (
                      <motion.div
                        key={plan.id}
                        className={`relative bg-white rounded-3xl border-2 overflow-hidden ${
                          plan.isPopular
                            ? "border-purple-500 shadow-xl shadow-purple-500/10"
                            : "border-gray-100"
                        }`}
                        variants={cardReveal}
                      >
                        {plan.isPopular && (
                          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                            <span className="px-4 py-1 bg-purple-600 text-white text-sm font-medium rounded-full">
                              Most Popular
                            </span>
                          </div>
                        )}

                        <div className="p-8">
                          <div className="flex items-center gap-3 mb-4">
                            <div
                              className={`w-12 h-12 bg-linear-to-br ${config.color} rounded-xl flex items-center justify-center`}
                            >
                              <TierIcon className="w-6 h-6 text-white" />
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-900 text-lg">
                                {plan.name
                                  .replace(" Monthly", "")
                                  .replace(" Annual", "")}
                              </h3>
                              <p
                                className={`text-sm font-medium ${config.badge} px-2 py-0.5 rounded-full inline-block`}
                              >
                                {plan.monthlyCredits} credits/mo
                              </p>
                            </div>
                          </div>

                          <div className="mb-6">
                            <div className="flex items-baseline gap-1">
                              <span className="text-4xl font-bold text-gray-900">
                                ${plan.price}
                              </span>
                              <span className="text-gray-500">
                                /{billingCycle === "yearly" ? "year" : "month"}
                              </span>
                            </div>
                            {billingCycle === "yearly" && savings > 0 && (
                              <p className="text-sm text-green-600 mt-1">
                                Save ${savings}/year
                              </p>
                            )}
                          </div>

                          <p className="text-gray-600 text-sm mb-6">
                            {plan.description}
                          </p>

                          <Button
                            onClick={() => handleSubscribe(plan)}
                            disabled={subscribing}
                            className={`w-full mb-6 ${
                              plan.isPopular
                                ? "bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                                : `bg-linear-to-r ${config.color}`
                            } text-white rounded-xl py-3`}
                          >
                            {subscribing ? (
                              <Loader2 className="w-5 h-5 animate-spin" />
                            ) : (
                              "Get Started"
                            )}
                            <ArrowRight className="w-4 h-4 ml-2" />
                          </Button>

                          <ul className="space-y-3">
                            {plan.features.map((feature, i) => (
                              <li
                                key={i}
                                className="flex items-start gap-3 text-sm"
                              >
                                <Check className="w-5 h-5 text-green-500 shrink-0" />
                                <span className="text-gray-600">{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    );
                  })}
                </motion.div>

                {/* Credit Packs */}
                {creditPacks.length > 0 && (
                  <div className="mt-16 bg-white rounded-3xl border border-gray-100 p-8">
                    <div className="text-center mb-8">
                      <h2 className="text-2xl font-bold text-gray-900 mb-2">
                        Need More Credits?
                      </h2>
                      <p className="text-gray-600">
                        Top-up packs never expire and are available to all
                        subscribers
                      </p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-6">
                      {creditPacks.map((pack) => (
                        <div
                          key={pack.id}
                          className={`relative p-6 rounded-2xl border-2 ${
                            pack.isPopular
                              ? "border-purple-500 bg-purple-50/50"
                              : "border-gray-100"
                          }`}
                        >
                          {pack.isPopular && (
                            <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-purple-600 text-white text-xs font-medium rounded-full">
                              Best Value
                            </span>
                          )}

                          <div className="flex items-center justify-between mb-4">
                            <div>
                              <h3 className="font-bold text-gray-900">
                                {pack.name}
                              </h3>
                              <p className="text-sm text-gray-500">
                                {pack.description}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-2xl font-bold text-gray-900">
                                ${pack.price}
                              </p>
                              <p className="text-xs text-gray-500">
                                ${(pack.price / pack.credits).toFixed(2)}/credit
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Zap className="w-5 h-5 text-purple-600" />
                              <span className="font-bold text-gray-900">
                                {pack.credits} credits
                              </span>
                            </div>
                            <Button
                              variant="outline"
                              className="rounded-xl"
                              disabled={!pack.paddlePriceId}
                            >
                              Buy Now
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Feature Comparison (Premium Tab) */}
        {activeTab === "premium" && (
          <section className="py-20 bg-white">
            <div className="max-w-4xl mx-auto px-4">
              <div className="text-center mb-12">
                <h2 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                  Free vs Premium
                </h2>
                <p className="text-gray-600">
                  See exactly what you get with a Premium subscription
                </p>
              </div>

              <div className="bg-gray-50 rounded-2xl overflow-hidden border">
                <div className="grid grid-cols-3 bg-[#070707] text-white">
                  <div className="p-4 font-semibold">Features</div>
                  <div className="p-4 text-center font-semibold">Free</div>
                  <div className="p-4 text-center font-semibold bg-[#6900FF]">
                    <div className="flex items-center justify-center gap-2">
                      <Crown className="w-4 h-4" />
                      Premium
                    </div>
                  </div>
                </div>

                {premiumFeatures.map((feature, index) => (
                  <div
                    key={index}
                    className={`grid grid-cols-3 ${index % 2 === 0 ? "bg-white" : "bg-gray-50"}`}
                  >
                    <div className="p-4 text-gray-700">{feature.name}</div>
                    <div className="p-4 flex justify-center">
                      {feature.free ? (
                        <Check className="w-5 h-5 text-green-500" />
                      ) : (
                        <X className="w-5 h-5 text-gray-300" />
                      )}
                    </div>
                    <div className="p-4 flex justify-center bg-[#6900FF]/5">
                      {feature.premium ? (
                        <Check className="w-5 h-5 text-[#6900FF]" />
                      ) : (
                        <X className="w-5 h-5 text-gray-300" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Testimonials */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-[1200px] mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                Loved by Subscribers
              </h2>
              <p className="text-gray-600">
                Join thousands of entrepreneurs who chose Zero Headache
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {testimonials.map((testimonial, index) => (
                <div
                  key={index}
                  className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm"
                >
                  <div className="flex items-center gap-1 mb-4">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className="w-4 h-4 text-yellow-400 fill-yellow-400"
                      />
                    ))}
                  </div>
                  <p className="text-gray-700 mb-6">
                    &ldquo;{testimonial.content}&rdquo;
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-linear-to-br from-[#6900FF] to-[#9B4DFF] rounded-full flex items-center justify-center text-white font-bold text-sm">
                      {testimonial.avatar}
                    </div>
                    <div>
                      <p className="font-semibold text-[#070707]">
                        {testimonial.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        {testimonial.role}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Value Props */}
        <section className="py-20 bg-white">
          <div className="max-w-[1200px] mx-auto px-4">
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: Zap,
                  title: "Instant Access",
                  description:
                    "Get immediate access to all premium features and AI tools the moment you subscribe.",
                },
                {
                  icon: Shield,
                  title: "Secure & Flexible",
                  description:
                    "Cancel anytime from your account. Your existing purchases are always yours to keep.",
                },
                {
                  icon: Crown,
                  title: "Lifetime Savings",
                  description:
                    "Your discount applies to every future purchase for as long as you're subscribed.",
                },
              ].map((prop, index) => (
                <div key={index} className="text-center">
                  <div className="w-16 h-16 bg-[#CB0000]/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <prop.icon className="w-8 h-8 text-[#CB0000]" />
                  </div>
                  <h3 className="font-heading font-bold text-xl text-[#070707] mb-2">
                    {prop.title}
                  </h3>
                  <p className="text-gray-600">{prop.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-3xl mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-gray-600">
                Everything you need to know about our plans
              </p>
            </div>

            <div className="space-y-4">
              {faqs.map((faq, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden"
                >
                  <button
                    onClick={() =>
                      setExpandedFaq(expandedFaq === index ? null : index)
                    }
                    className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-semibold text-[#070707]">
                      {faq.question}
                    </span>
                    {expandedFaq === index ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                  {expandedFaq === index && (
                    <div className="px-6 pb-4">
                      <p className="text-gray-600">{faq.answer}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-20 glass-cta-section relative">
          <MinimalOrbs />
          <motion.div
            className="relative z-10 max-w-3xl mx-auto px-4 text-center"
            initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
            whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.6 }}
          >
            <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#F5A623]/20 to-[#CB0000]/10 flex items-center justify-center mx-auto mb-6">
              <Crown className="w-8 h-8 text-[#F5A623]" />
            </div>
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
              Ready to Grow Your Business?
            </h2>
            <p className="text-[#1a1a1a]/70 text-lg mb-8">
              Join today and unlock premium products, AI tools, and exclusive
              discounts. Cancel anytime.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                onClick={() => {
                  if (activeTab === "premium" && currentPlan) {
                    handleSubscribe(currentPlan);
                  } else {
                    const popularAi = filteredAiPlans.find((p) => p.isPopular);
                    if (popularAi) handleSubscribe(popularAi);
                  }
                }}
                className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group"
                disabled={subscribing}
              >
                {subscribing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Get Started Now
                    <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </Button>
              <Link href="/shop">
                <Button
                  variant="outline"
                  className="border-[#070707]/20 text-[#070707] hover:bg-[#070707]/5 font-semibold px-8 py-6 rounded-full"
                >
                  Browse Products First
                </Button>
              </Link>
            </div>
          </motion.div>
        </section>
      </main>
      <Footer />
    </>
  );
}

// Default export wraps PricingContent in Suspense for useSearchParams
export default function PricingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="glass-content-card p-12 text-center">
            <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin mx-auto" />
            <p className="text-[#1a1a1a]/60 mt-4">Loading pricing...</p>
          </div>
        </div>
      }
    >
      <PricingContent />
    </Suspense>
  );
}
