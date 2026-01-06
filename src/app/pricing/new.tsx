"use client";

import { useState, useEffect, Suspense } from "react";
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
  Percent,
  DollarSign,
  Users,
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
    buttonBg: string;
    buttonHover: string;
  }
> = {
  starter: {
    icon: Zap,
    gradient: "from-blue-500 to-cyan-500",
    bgLight: "bg-blue-50",
    textColor: "text-blue-600",
    borderColor: "border-blue-200",
    buttonBg: "bg-blue-600",
    buttonHover: "hover:bg-blue-700",
  },
  pro: {
    icon: Crown,
    gradient: "from-purple-600 to-pink-500",
    bgLight: "bg-purple-50",
    textColor: "text-purple-600",
    borderColor: "border-purple-400",
    buttonBg: "bg-purple-600",
    buttonHover: "hover:bg-purple-700",
  },
  elite: {
    icon: Star,
    gradient: "from-amber-500 to-orange-500",
    bgLight: "bg-amber-50",
    textColor: "text-amber-600",
    borderColor: "border-amber-200",
    buttonBg: "bg-amber-500",
    buttonHover: "hover:bg-amber-600",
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

  // Calculate annual savings percentage
  const getSavingsPercent = (tierSlug: string) => {
    const monthly = plans.find(
      (p) => p.tierSlug === tierSlug && p.billingInterval === "month"
    );
    const annual = plans.find(
      (p) => p.tierSlug === tierSlug && p.billingInterval === "year"
    );
    if (monthly && annual) {
      const yearlyIfMonthly = monthly.price * 12;
      const savings = yearlyIfMonthly - annual.price;
      return Math.round((savings / yearlyIfMonthly) * 100);
    }
    return 0;
  };

  // Get core features for a plan (first 3 with icons)
  const getCoreFeatures = (plan: SubscriptionPlan) => {
    return [
      {
        icon: Brain,
        label: `${plan.monthlyCredits} AI credits/month`,
        highlight: plan.monthlyCredits >= 500,
      },
      {
        icon: Percent,
        label: `${plan.storeDiscountPercent}% store discount`,
        highlight: plan.storeDiscountPercent >= 20,
      },
      {
        icon: Users,
        label:
          plan.tierSlug === "elite"
            ? "Unlimited AI sessions"
            : plan.tierSlug === "pro"
              ? "Priority AI access"
              : "Standard AI access",
        highlight: plan.tierSlug === "elite",
      },
    ];
  };

  // Get additional features for a plan
  const getAdditionalFeatures = (plan: SubscriptionPlan) => {
    const features: string[] = [];

    if (plan.tierSlug !== "starter") {
      features.push(
        `Everything in ${plan.tierSlug === "elite" ? "Pro" : "Starter"} Plan`
      );
    }

    if (plan.hasPremiumProducts) {
      features.push("Premium products access");
    }

    if (plan.hasEarlyAccess) {
      features.push("Early access to releases");
    }

    if (plan.hasPrioritySupport) {
      features.push("Priority support");
    }

    // Add any custom features from database
    if (plan.features && plan.features.length > 0) {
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
        if (!isTemplated && !features.includes(f)) {
          features.push(f);
        }
      });
    }

    return features;
  };

  const handleSubscribe = async (plan: SubscriptionPlan) => {
    if (!isSignedIn) {
      window.location.href = "/login?redirect_url=/pricing";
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
        customer: {
          email: user?.emailAddresses?.[0]?.emailAddress || "",
        },
        settings: {
          successUrl: `${window.location.origin}/account?subscribed=true&plan=${plan.slug}`,
        },
      });
    } catch (error) {
      console.error("Subscription checkout error:", error);
      toast.error("Failed to start checkout. Please try again.");
    } finally {
      setSubscribing(null);
    }
  };

  const handleBuyCredits = async (pack: CreditPack) => {
    if (!isSignedIn) {
      window.location.href = "/login?redirect_url=/pricing";
      return;
    }

    if (!pack.paddlePriceId) {
      toast.error("Credit pack not configured. Please contact support.");
      return;
    }

    try {
      openCheckout({
        items: [{ priceId: pack.paddlePriceId, quantity: 1 }],
        customer: {
          email: user?.emailAddresses?.[0]?.emailAddress || "",
        },
        settings: {
          successUrl: `${window.location.origin}/account?credits=added`,
        },
      });
    } catch (error) {
      console.error("Checkout error:", error);
      toast.error("Failed to start checkout");
    }
  };

  const scrollToComparison = () => {
    document
      .getElementById("faq-section")
      ?.scrollIntoView({ behavior: "smooth" });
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
                Choose Your <span className="gradient-text">Growth Plan</span>
              </h1>

              <p className="text-lg text-gray-600 mb-8">
                AI-powered tools, exclusive store discounts, and premium content
                — all in one subscription.
              </p>

              {/* Billing Toggle */}
              <div className="inline-flex items-center p-1.5 bg-gray-100 rounded-full">
                <button
                  onClick={() => setBillingCycle("monthly")}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    billingCycle === "monthly"
                      ? "bg-white text-gray-900 shadow-md"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Monthly
                </button>
                <button
                  onClick={() => setBillingCycle("yearly")}
                  className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                    billingCycle === "yearly"
                      ? "bg-[#CB0000] text-white shadow-md"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  Yearly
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
                className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto items-start"
              >
                {filteredPlans.map((plan) => {
                  const config =
                    TIER_CONFIG[plan.tierSlug] || TIER_CONFIG.starter;
                  const savingsPercent = getSavingsPercent(plan.tierSlug);
                  const coreFeatures = getCoreFeatures(plan);
                  const additionalFeatures = getAdditionalFeatures(plan);
                  const monthlyPrice =
                    billingCycle === "yearly"
                      ? Math.round(plan.price / 12)
                      : plan.price;

                  return (
                    <motion.div
                      key={plan.id}
                      variants={shouldAnimate ? cardReveal : undefined}
                      className={`relative bg-white rounded-2xl shadow-lg overflow-hidden transition-all hover:shadow-xl ${
                        plan.isPopular
                          ? `border-2 ${config.borderColor} ring-1 ring-purple-200`
                          : "border border-gray-200"
                      }`}
                    >
                      {/* Popular Badge - Top Center */}
                      {plan.isPopular && (
                        <div className="absolute -top-px left-1/2 -translate-x-1/2">
                          <div className="px-4 py-1.5 bg-linear-to-r from-purple-600 to-pink-500 text-white text-xs font-bold rounded-b-xl">
                            Most Popular
                          </div>
                        </div>
                      )}

                      <div className="p-6 pt-8">
                        {/* Plan Name & Discount Badge */}
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="text-2xl font-bold text-gray-900">
                            {plan.name
                              .replace(/Monthly|Annual|Yearly/gi, "")
                              .trim()}
                          </h3>
                          {billingCycle === "yearly" && savingsPercent > 0 && (
                            <span className="px-2.5 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-full">
                              {savingsPercent}% off
                            </span>
                          )}
                        </div>

                        {/* Description */}
                        <p className="text-sm text-gray-500 mb-6">
                          {plan.description || "Perfect for growing businesses"}
                        </p>

                        {/* Price */}
                        <div className="mb-2">
                          <div className="flex items-baseline gap-1">
                            <span className="text-4xl font-black text-gray-900">
                              ${monthlyPrice}
                            </span>
                            <span className="text-gray-500 font-medium">
                              /mo
                            </span>
                          </div>
                          {billingCycle === "yearly" && (
                            <p className="text-sm text-gray-400 mt-1">
                              Billed at ${plan.price}/yr
                            </p>
                          )}
                        </div>

                        {/* Subscribe Button */}
                        <Button
                          onClick={() => handleSubscribe(plan)}
                          disabled={subscribing === plan.id}
                          className={`w-full h-12 mt-4 text-white font-semibold rounded-xl transition-all ${config.buttonBg} ${config.buttonHover}`}
                        >
                          {subscribing === plan.id ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Processing...
                            </>
                          ) : (
                            <>
                              Get started
                              <ArrowRight className="w-4 h-4 ml-2" />
                            </>
                          )}
                        </Button>

                        {/* Money-back guarantee */}
                        <div className="flex items-center justify-center gap-2 mt-4 text-sm text-gray-500">
                          <DollarSign className="w-4 h-4" />
                          <span>14-day money-back guarantee</span>
                        </div>

                        {/* Divider */}
                        <div className="border-t border-gray-100 my-6" />

                        {/* Core Features with Icons */}
                        <div className="space-y-4 mb-6">
                          {coreFeatures.map((feature, i) => {
                            const Icon = feature.icon;
                            return (
                              <div
                                key={i}
                                className="flex items-center gap-3 text-sm"
                              >
                                <div
                                  className={`w-8 h-8 rounded-lg ${config.bgLight} flex items-center justify-center`}
                                >
                                  <Icon
                                    className={`w-4 h-4 ${config.textColor}`}
                                  />
                                </div>
                                <span
                                  className={
                                    feature.highlight
                                      ? "font-semibold text-gray-900"
                                      : "text-gray-600"
                                  }
                                >
                                  {feature.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Additional Features Section */}
                        {additionalFeatures.length > 0 && (
                          <>
                            <p className="text-sm font-semibold text-gray-900 mb-3">
                              Additional Features:
                            </p>
                            <div className="space-y-2.5">
                              {additionalFeatures.map((feature, i) => (
                                <div
                                  key={i}
                                  className="flex items-center gap-3 text-sm"
                                >
                                  <div className="flex items-center justify-center w-5">
                                    <Check
                                      className={`w-4 h-4 ${config.textColor}`}
                                    />
                                  </div>
                                  <span className="text-gray-600">
                                    {feature.includes("Plan") ? (
                                      <span>
                                        Everything in{" "}
                                        <span className={config.textColor}>
                                          {feature.split("in ")[1]}
                                        </span>
                                      </span>
                                    ) : (
                                      feature
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </>
                        )}

                        {/* Compare plans button */}
                        <button
                          onClick={scrollToComparison}
                          className="w-full mt-6 py-3 text-sm font-medium text-gray-500 hover:text-gray-700 border border-gray-200 rounded-xl hover:bg-gray-50 transition-colors flex items-center justify-center gap-2"
                        >
                          Compare plans
                          <ChevronDown className="w-4 h-4" />
                        </button>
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
                    className={`relative bg-white rounded-2xl p-6 border transition-all hover:shadow-lg ${
                      pack.isPopular
                        ? "border-purple-300 ring-2 ring-purple-100"
                        : "border-gray-200"
                    }`}
                  >
                    {pack.isPopular && (
                      <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-purple-600 text-white text-xs font-bold rounded-full">
                        Best Value
                      </span>
                    )}

                    <div className="text-center">
                      <div className="w-14 h-14 bg-linear-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                        <Sparkles className="w-7 h-7 text-white" />
                      </div>

                      <h3 className="text-xl font-bold text-gray-900 mb-1">
                        {pack.name}
                      </h3>
                      <p className="text-sm text-gray-500 mb-4">
                        {pack.credits} AI credits
                      </p>

                      <div className="flex items-baseline justify-center gap-1 mb-4">
                        <span className="text-3xl font-black text-gray-900">
                          ${pack.price}
                        </span>
                        <span className="text-gray-400 text-sm">one-time</span>
                      </div>

                      <p className="text-xs text-gray-500 mb-4">
                        ${(pack.price / pack.credits).toFixed(2)} per credit
                      </p>

                      <Button
                        onClick={() => handleBuyCredits(pack)}
                        variant={pack.isPopular ? "default" : "outline"}
                        className={`w-full ${
                          pack.isPopular
                            ? "bg-purple-600 hover:bg-purple-700 text-white"
                            : ""
                        }`}
                      >
                        Buy Credits
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* FAQ Section */}
        <section id="faq-section" className="py-16">
          <div className="container mx-auto px-4 max-w-3xl">
            <motion.div
              initial={shouldAnimate ? { opacity: 0 } : undefined}
              whileInView={shouldAnimate ? { opacity: 1 } : undefined}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl font-bold mb-4">
                Frequently Asked Questions
              </h2>
              <p className="text-gray-600">
                Everything you need to know about our plans and pricing.
              </p>
            </motion.div>

            <div className="space-y-4">
              {FAQ_ITEMS.map((item, index) => (
                <div
                  key={index}
                  className="bg-white rounded-xl border border-gray-200 overflow-hidden"
                >
                  <button
                    onClick={() =>
                      setExpandedFaq(expandedFaq === index ? null : index)
                    }
                    className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
                  >
                    <span className="font-semibold text-gray-900">
                      {item.question}
                    </span>
                    {expandedFaq === index ? (
                      <ChevronUp className="w-5 h-5 text-gray-500" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-gray-500" />
                    )}
                  </button>
                  {expandedFaq === index && (
                    <div className="px-5 pb-5 text-gray-600">{item.answer}</div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 bg-linear-to-r from-[#CB0000] to-purple-600">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to accelerate your growth?
            </h2>
            <p className="text-white/80 mb-8 max-w-xl mx-auto">
              Join thousands of entrepreneurs using our AI tools and premium
              resources to build successful businesses.
            </p>
            <Button
              size="lg"
              className="bg-white text-[#CB0000] hover:bg-gray-100 font-bold px-8"
            >
              Get Started Today
              <ArrowRight className="w-5 h-5 ml-2" />
            </Button>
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
