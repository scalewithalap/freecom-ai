"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Crown,
  Zap,
  Star,
  ArrowRight,
  Loader2,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Brain,
  ShoppingBag,
  Percent,
  Gift,
  Shield,
  Clock,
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
    gradient: "from-blue-500 to-cyan-500",
    bgLight: "bg-blue-50",
    textColor: "text-blue-600",
    borderColor: "border-blue-200",
  },
  pro: {
    icon: Crown,
    gradient: "from-purple-600 to-pink-500",
    bgLight: "bg-purple-50",
    textColor: "text-purple-600",
    borderColor: "border-purple-200",
  },
  elite: {
    icon: Star,
    gradient: "from-amber-500 to-orange-500",
    bgLight: "bg-amber-50",
    textColor: "text-amber-600",
    borderColor: "border-amber-200",
  },
};

const FAQ_ITEMS = [
  {
    question: "Can I switch plans anytime?",
    answer:
      "Yes! You can upgrade or downgrade your plan at any time. When upgrading, you'll be charged the prorated difference. When downgrading, the change takes effect at your next billing cycle.",
  },
  {
    question: "What happens to my AI credits if I cancel?",
    answer:
      "Your AI credits remain available until the end of your current billing period. After that, any unused credits expire. We recommend using your credits before canceling.",
  },
  {
    question: "Do store discounts apply to bundles?",
    answer:
      "Yes! Your subscriber discount applies to all products and bundles in our store, stacking with any existing promotions.",
  },
  {
    question: "What are AI credits used for?",
    answer:
      "AI credits power our AI tools: Content Studio for marketing copy, Business Brain for strategic advice, and Document Analyzer. Each generation consumes 1 credit.",
  },
  {
    question: "Is there a free trial?",
    answer:
      "We don't offer a free trial, but you can browse our shop and use the AI Concierge chat for free. If you're not satisfied, we offer a 14-day money-back guarantee on all subscriptions.",
  },
];

function PricingPageContent() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [creditPacks, setCreditPacks] = useState<CreditPack[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const { openCheckout } = usePaddle();
  const { user, isSignedIn } = useUser();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  // Fetch subscription plans and credit packs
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
      } catch (error) {
        console.error("Error fetching pricing data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Filter plans by billing interval
  const filteredPlans = plans.filter(
    (p) => p.billingInterval === (billingCycle === "monthly" ? "month" : "year")
  );

  // Calculate annual savings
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

  // Generate features from plan data using templates
  const generatePlanFeatures = (plan: SubscriptionPlan): string[] => {
    const features: string[] = [];

    // Template-based features with variables
    if (plan.monthlyCredits > 0) {
      features.push(`${plan.monthlyCredits} AI credits/month`);
    }

    if (plan.storeDiscountPercent > 0) {
      features.push(`Extra ${plan.storeDiscountPercent}% off all purchases`);
    }

    if (plan.hasPremiumProducts) {
      features.push("Access to premium products & bundles");
    }

    if (plan.hasEarlyAccess) {
      features.push("Early access to new releases");
    }

    if (plan.hasPrioritySupport) {
      features.push("Priority customer support");
    }

    // Add any additional features from database
    if (plan.features && plan.features.length > 0) {
      // Filter out features that are already templated above
      const templatedPatterns = [
        /^\d+ AI credits/i,
        /extra.*\d+%.*off/i,
        /\d+%.*discount/i,
        /premium products/i,
        /early access/i,
        /priority.*support/i,
      ];

      plan.features.forEach((f) => {
        const isTemplated = templatedPatterns.some((pattern) =>
          pattern.test(f)
        );
        if (!isTemplated) {
          features.push(f);
        }
      });
    }

    return features;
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
          clerk_id: user?.id || "",
          credit_pack: pack.slug,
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

      <main className="min-h-screen bg-linear-to-b from-gray-50 via-white to-gray-50">
        {/* Hero Section */}
        <section className="relative pt-24 pb-12 overflow-hidden">
          <HeroOrbs />
          <div className="container mx-auto px-4 relative z-10">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.6 }}
              className="text-center max-w-3xl mx-auto"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-purple-100 rounded-full text-purple-700 text-sm font-medium mb-6">
                <Sparkles className="w-4 h-4" />
                Simple, transparent pricing
              </div>

              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
                Choose Your <span className="gradient-text">Growth Plan.</span>
              </h1>

              <p className="text-lg text-gray-600 mb-8">
                AI-powered tools, exclusive store discounts, and premium content
                — all in one subscription. Pick the plan that fits your journey.
              </p>

              {/* Billing Toggle */}
              <div className="inline-flex items-center gap-2 p-1 bg-gray-100 rounded-full">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${
                    billingCycle === "monthly"
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${
                    billingCycle === "yearly"
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Yearly
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                    Save 20%
                  </span>
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="py-12">
          <div className="container mx-auto px-4">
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
                className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto"
              >
                {filteredPlans.map((plan) => {
                  const config =
                    TIER_CONFIG[plan.tierSlug] || TIER_CONFIG.starter;
                  const Icon = config.icon;
                  const savings = getAnnualSavings(plan.tierSlug);

                  return (
                    <motion.div
                      key={plan.id}
                      variants={shouldAnimate ? cardReveal : undefined}
                      className={`relative bg-white rounded-2xl border-2 overflow-hidden transition-all hover:shadow-xl ${
                        plan.isPopular
                          ? "border-purple-400 shadow-lg ring-2 ring-purple-100"
                          : "border-gray-200"
                      }`}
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
                            <h3 className="text-xl font-bold text-gray-900">
                              {plan.name}
                            </h3>
                            <p className="text-sm text-gray-600">
                              {plan.description}
                            </p>
                          </div>
                        </div>

                        {/* Price */}
                        <div className="flex items-baseline justify-center gap-1 mb-2">
                          <span className="text-4xl font-bold text-gray-900">
                            $
                            {billingCycle === "monthly"
                              ? `${plan.price}`
                              : `${plan.price / 12}`}
                          </span>
                          <span className="text-gray-500">
                            /
                            {billingCycle === "monthly"
                              ? "month"
                              : `month billed yearly as $${(plan.price / 12) * 12}`}
                          </span>
                        </div>

                        {billingCycle === "yearly" && savings > 0 && (
                          <p className="text-sm text-green-600 font-medium text-center">
                            🎉 Save ${savings.toFixed(0)}/year
                          </p>
                        )}
                      </div>

                      {/* Benefits Highlights */}
                      <div className="p-6 border-t border-gray-100">
                        <div className="grid grid-cols-2 gap-3 mb-6">
                          <div className="flex items-center gap-2 text-sm">
                            <Brain className={`w-4 h-4 ${config.textColor}`} />
                            <span className="font-medium">
                              {plan.monthlyCredits} AI Credits
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm">
                            <Percent
                              className={`w-4 h-4 ${config.textColor}`}
                            />
                            <span className="font-medium">
                              {plan.storeDiscountPercent}% Off Store
                            </span>
                          </div>
                          {plan.hasPremiumProducts && (
                            <div className="flex items-center gap-2 text-sm">
                              <ShoppingBag
                                className={`w-4 h-4 ${config.textColor}`}
                              />
                              <span>Premium Products</span>
                            </div>
                          )}
                          {plan.hasEarlyAccess && (
                            <div className="flex items-center gap-2 text-sm">
                              <Clock
                                className={`w-4 h-4 ${config.textColor}`}
                              />
                              <span>Early Access</span>
                            </div>
                          )}
                          {plan.hasPrioritySupport && (
                            <div className="flex items-center gap-2 text-sm">
                              <Shield
                                className={`w-4 h-4 ${config.textColor}`}
                              />
                              <span>Priority Support</span>
                            </div>
                          )}
                        </div>

                        {/* Feature List */}
                        <div className="space-y-3 mb-6">
                          {generatePlanFeatures(plan).map((feature, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-2 text-sm text-gray-600"
                            >
                              <Check
                                className={`w-4 h-4 mt-0.5 ${config.textColor} shrink-0`}
                              />
                              <span>{feature}</span>
                            </div>
                          ))}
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
            <motion.div
              initial={shouldAnimate ? { opacity: 0 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1 } : undefined}
              viewport={{ once: true }}
              className="text-center mb-10"
            >
              <h2 className="text-3xl font-bold mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-gray-600">
                Got questions? We&apos;ve got answers.
              </p>
            </motion.div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((faq, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden"
                >
                  <button
                    onClick={() =>
                      setExpandedFaq(expandedFaq === index ? null : index)
                    }
                    className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-medium text-gray-900">
                      {faq.question}
                    </span>
                    {expandedFaq === index ? (
                      <ChevronUp className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                  {expandedFaq === index && (
                    <div className="px-6 pb-4 text-gray-600">{faq.answer}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16">
          <div className="container mx-auto px-4">
            <div className="relative max-w-4xl mx-auto bg-linear-to-r from-purple-600 to-pink-500 rounded-3xl p-8 md:p-12 overflow-hidden">
              <MinimalOrbs />
              <div className="relative z-10 text-center text-white">
                <h2 className="text-3xl md:text-4xl font-bold mb-4">
                  Ready to Grow Your Business?
                </h2>
                <p className="text-lg opacity-90 mb-8 max-w-xl mx-auto">
                  Join thousands of entrepreneurs using our AI tools and premium
                  resources to work smarter, not harder.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/shop">
                    <Button
                      size="lg"
                      className="bg-white text-purple-600 hover:bg-gray-100 font-medium"
                    >
                      Browse Products
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                  <Link href="/studio">
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-white text-white hover:bg-white/10 font-medium"
                    >
                      Try AI Studio
                      <Sparkles className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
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
