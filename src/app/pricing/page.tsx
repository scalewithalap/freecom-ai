"use client";

import { useState, useEffect, Suspense } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Loader2,
  Sparkles,
  Percent,
  Gift,
  PackagePlus,
  Flame,
  Bot,
  DollarSign,
  UserStar,
  ShieldCheck,
  Zap,
  Lock,
  Check,
  Minus,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { Button } from "@/components/ui/button";
import { usePaddle } from "@/components/providers/paddle-provider";
import { useUser } from "@clerk/nextjs";
import {
  staggerContainer,
  cardReveal,
  MinimalOrbs,
} from "@/components/shared/PageAnimations";
import { FAQSection } from "@/components/faq/FAQSection";
import { BillingIntervalToggle } from "@/components/pricing/BillingIntervalToggle";
import {
  PricingCard,
  SubscriptionPlan,
  PlanFeature,
} from "@/components/pricing/PricingCard";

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

interface AIFeature {
  id: string;
  feature_key: string;
  name: string;
  credits_per_use: number;
  is_active: boolean;
}

// Comparison Data
const comparisonFeatures = [
  {
    category: "Core Platform",
    features: [
      { name: "Access to Store", free: true, pro: true, enterprise: true },
      {
        name: "Member Discounts",
        free: "0%",
        pro: "20%",
        enterprise: "Custom",
      },
      { name: "Purchase History", free: true, pro: true, enterprise: true },
    ],
  },
  {
    category: "AI Tools",
    features: [
      {
        name: "Monthly Credits",
        free: "0",
        pro: "500",
        enterprise: "Unlimited",
      },
      { name: "GPT-4 Access", free: false, pro: true, enterprise: true },
      { name: "Image Generation", free: false, pro: true, enterprise: true },
      { name: "Priority Processing", free: false, pro: true, enterprise: true },
    ],
  },
  {
    category: "Support",
    features: [
      { name: "Response Time", free: "48h", pro: "24h", enterprise: "1h" },
      { name: "Dedicated Manager", free: false, pro: false, enterprise: true },
    ],
  },
];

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

  useEffect(() => {
    const fetchData = async () => {
      try {
        const plansRes = await fetch("/api/subscription/plans?ai=true");
        if (plansRes.ok) {
          const data = await plansRes.json();
          setPlans(data.plans || []);
        }

        const packsRes = await fetch("/api/credits/topup");
        if (packsRes.ok) {
          const data = await packsRes.json();
          setCreditPacks(data.packs || []);
        }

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
        // Ignore errors
      }
    };
    fetchAffiliateCode();
  }, []);

  const filteredPlans = plans.filter(
    (p) => p.billingInterval === (billingCycle === "monthly" ? "month" : "year")
  );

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

  const getCoreFeatures = (plan: SubscriptionPlan): PlanFeature[] => {
    const baseFeatures: PlanFeature[] = [
      { icon: Bot, label: `${plan.monthlyCredits} AI credits/month` },
      {
        icon: Percent,
        label: `Extra ${plan.storeDiscountPercent}% Discount on Purchases`,
      },
    ];

    const aiToolFeatures = aiFeatures
      .filter((feature) => feature.feature_key !== "support_chat")
      .map((feature) => ({
        icon: Sparkles,
        label: `Access to ${feature.name}`,
      }));

    const additionalFeatures: PlanFeature[] = [
      { icon: Flame, label: `Unlock premium products & bundles` },
      { icon: PackagePlus, label: `Early access to new releases` },
      { icon: UserStar, label: `Priority customer support` },
    ];

    return [...baseFeatures, ...aiToolFeatures, ...additionalFeatures];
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
      <main className="pb-10 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: Zap, text: "Simple Pricing" }}
          title="Invest in Your"
          gradientTitle="Execution System"
          description="Unlock the full suite of high-leverage AI tools. Simple transparent pricing. No hidden fees. Just ROI."
          floatingElements={[
            {
              content: <Percent className="w-14 h-14 text-green-400/30" />,
              position: "top-24 left-[8%]",
              delay: 0,
            },
            {
              content: <DollarSign className="w-10 h-10 text-purple-400/30" />,
              position: "bottom-12 right-[12%]",
              delay: 1.2,
            },
            {
              content: <Lock className="w-12 h-12 text-blue-400/30" />,
              position: "top-32 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <section className="max-w-[1440px] mx-auto w-[95%] px-5 pb-4 relative z-10">
          <BillingIntervalToggle
            billingCycle={billingCycle}
            onToggle={setBillingCycle}
            savingsLabel="Save 50%"
            className="justify-center mb-12"
          />

          <div className="container mx-auto">
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
              </div>
            ) : filteredPlans.length === 0 ? (
              <div className="text-center py-20 glass-content-card max-w-lg mx-auto">
                <p className="text-gray-500 font-medium">
                  No plans available at the moment.
                </p>
              </div>
            ) : (
              <motion.div
                key={billingCycle}
                variants={shouldAnimate ? staggerContainer : undefined}
                initial="hidden"
                animate="visible"
                className="grid lg:grid-cols-3 gap-8 mx-auto max-w-7xl"
              >
                {filteredPlans.map((plan, index) => (
                  <motion.div
                    key={plan.id}
                    variants={shouldAnimate ? cardReveal : undefined}
                  >
                    <PricingCard
                      plan={plan}
                      billingCycle={billingCycle}
                      isProcessing={subscribing === plan.id}
                      onSubscribe={handleSubscribe}
                      variant="full"
                      isMiddleCard={index === 1}
                      annualSavings={getAnnualSavings(plan.tierSlug || "")}
                      coreFeatures={getCoreFeatures(plan)}
                      ctaLabel="Get Started"
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>

          {/* Trust Indicators */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
            <div className="flex flex-col items-center text-center gap-2">
              <ShieldCheck className="w-8 h-8 text-zh-primary" />
              <span className="font-semibold text-sm">Secure Payment</span>
            </div>
            <div className="flex flex-col items-center text-center gap-2">
              <Zap className="w-8 h-8 text-zh-primary" />
              <span className="font-semibold text-sm">Instant Access</span>
            </div>
            <div className="flex flex-col items-center text-center gap-2">
              <Lock className="w-8 h-8 text-zh-primary" />
              <span className="font-semibold text-sm">AES-256 Encryption</span>
            </div>
            <div className="flex flex-col items-center text-center gap-2">
              <DollarSign className="w-8 h-8 text-zh-primary" />
              <span className="font-semibold text-sm">Cancel Anytime</span>
            </div>
          </div>
        </section>

        {/* ROI / Logic Section (New Insight) */}
        <section className="py-20 bg-linear-to-b from-transparent to-purple-50/50">
          <div className="max-w-4xl mx-auto px-6 text-center">
            <h2 className="text-3xl font-heading font-bold text-zh-headline mb-4">
              The Cost of Inaction
            </h2>
            <p className="text-xl text-gray-600 mb-12">
              Why a subscription pays for itself in ~3 days.
            </p>

            <div className="grid md:grid-cols-3 gap-8">
              <div className="glass-content-card p-6">
                <div className="text-4xl font-bold text-gray-400 mb-2">2h</div>
                <p className="text-sm font-medium text-gray-500">
                  Average time wasted on manual tasks/day
                </p>
              </div>
              <div className="glass-content-card p-6 relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-zh-primary text-white text-xs font-bold px-3 py-1 rounded-full">
                  YOU
                </div>
                <div className="text-4xl font-bold text-zh-primary mb-2">
                  10x
                </div>
                <p className="text-sm font-medium text-gray-500">
                  Velocity multiplier with AI tools
                </p>
              </div>
              <div className="glass-content-card p-6">
                <div className="text-4xl font-bold text-green-600 mb-2">
                  $500+
                </div>
                <p className="text-sm font-medium text-gray-500">
                  Value of time reclaimed per month
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Comparison Table (New Insight) */}
        <section className="py-20 max-w-7xl mx-auto px-6">
          <div className="glass-content-card p-8 md:p-12 overflow-x-auto">
            <h2 className="text-2xl font-bold mb-8 text-center text-zh-headline">
              Detailed Feature Breakdown
            </h2>

            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-4 px-4 text-gray-500 font-medium">
                    Feature
                  </th>
                  <th className="text-center py-4 px-4 font-bold text-gray-700">
                    Free
                  </th>
                  <th className="text-center py-4 px-4 font-bold text-zh-primary text-lg">
                    Pro Member
                  </th>
                  <th className="text-center py-4 px-4 font-bold text-gray-700">
                    Enterprise
                  </th>
                </tr>
              </thead>
              <tbody>
                {comparisonFeatures.map((group, idx) => (
                  <>
                    <tr key={idx} className="bg-gray-50/50">
                      <td
                        colSpan={4}
                        className="py-3 px-4 font-bold text-gray-900 text-sm uppercase tracking-wide"
                      >
                        {group.category}
                      </td>
                    </tr>
                    {group.features.map((feat, fIdx) => (
                      <tr
                        key={`${idx}-${fIdx}`}
                        className="border-b border-gray-100/50 hover:bg-gray-50 transition-colors"
                      >
                        <td className="py-4 px-4 text-gray-600 font-medium">
                          {feat.name}
                        </td>
                        <td className="py-4 px-4 text-center text-gray-600">
                          {feat.free === true ? (
                            <Check className="w-5 h-5 text-green-500 mx-auto" />
                          ) : feat.free === false ? (
                            <Minus className="w-5 h-5 text-gray-300 mx-auto" />
                          ) : (
                            feat.free
                          )}
                        </td>
                        <td className="py-4 px-4 text-center font-bold text-zh-headline bg-purple-50/30">
                          {feat.pro === true ? (
                            <Check className="w-5 h-5 text-zh-primary mx-auto" />
                          ) : feat.pro === false ? (
                            <Minus className="w-5 h-5 text-gray-300 mx-auto" />
                          ) : (
                            feat.pro
                          )}
                        </td>
                        <td className="py-4 px-4 text-center text-gray-600">
                          {feat.enterprise === true ? (
                            <Check className="w-5 h-5 text-blue-500 mx-auto" />
                          ) : feat.enterprise === false ? (
                            <Minus className="w-5 h-5 text-gray-300 mx-auto" />
                          ) : (
                            feat.enterprise
                          )}
                        </td>
                      </tr>
                    ))}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {creditPacks.length > 0 && (
          <section className="py-24 bg-white/50 backdrop-blur-sm relative z-0">
            <div className="container mx-auto px-4">
              <div className="text-center mb-12 max-w-2xl mx-auto">
                <span className="text-zh-primary font-bold tracking-wide text-sm uppercase mb-2 block">
                  Usage Based
                </span>
                <h2 className="text-4xl font-heading font-bold mb-4 text-zh-headline">
                  Need Extra Credits?
                </h2>
                <p className="text-gray-600">
                  Top up your account instantly. Credits never expire and
                  rollover forever.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
                {creditPacks.map((pack) => (
                  <div
                    key={pack.id}
                    className={`bg-white rounded-2xl p-8 border hover:shadow-xl transition-all duration-300 hover:-translate-y-1 ${
                      pack.isPopular
                        ? "border-purple-300 ring-4 ring-purple-100/50"
                        : "border-gray-100 shadow-sm"
                    }`}
                  >
                    {pack.isPopular && (
                      <span className="inline-block px-3 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-full mb-4">
                        MOST POPULAR
                      </span>
                    )}
                    <h3 className="text-2xl font-bold mb-1 text-zh-headline">
                      {pack.name}
                    </h3>
                    <div className="flex items-baseline gap-1 mb-6">
                      <span className="text-4xl font-bold text-gray-900">
                        ${pack.price}
                      </span>
                    </div>

                    <ul className="space-y-3 mb-8">
                      <li className="flex items-center gap-2 text-gray-600 text-sm">
                        <Sparkles className="w-4 h-4 text-zh-primary" />
                        {pack.credits} Total Costs
                      </li>
                      <li className="flex items-center gap-2 text-gray-600 text-sm">
                        <Check className="w-4 h-4 text-green-500" />
                        No Expiration
                      </li>
                    </ul>

                    <Button
                      onClick={() => handleBuyCreditPack(pack)}
                      variant={pack.isPopular ? "default" : "outline"}
                      className={`w-full font-bold h-12 rounded-xl ${pack.isPopular ? "bg-zh-primary hover:bg-zh-primary-hover" : ""}`}
                    >
                      <Gift className="w-4 h-4 mr-2" />
                      Buy {pack.credits} Credits
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="py-24">
          <div className="container mx-auto px-4 max-w-4xl">
            <FAQSection
              category="billing"
              title="Common Questions"
              variant="full" // Changed to default for bigger look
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
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
        </div>
      }
    >
      <PricingPageContent />
    </Suspense>
  );
}
