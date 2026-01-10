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

  // Fetch affiliate referral code from cookie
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
      <main className="pb-10 min-h-screen glass-page-section">
        {/* Internal Hero Section */}
        <InternalHeroSection
          badge={{ icon: DollarSign, text: "Pricing Plans" }}
          title="Simple & Transparent"
          gradientTitle="Pricing"
          description="AI-powered tools, exclusive store discounts, and premium content — all in one subscription. Choose the plan that helps you grow & be the best."
          floatingElements={[
            {
              content: <DollarSign className="w-14 h-14 text-green-400/30" />,
              position: "top-24 left-[8%]",
              delay: 0,
            },
            {
              content: <Percent className="w-10 h-10 text-purple-400/30" />,
              position: "bottom-12 right-[12%]",
              delay: 1.2,
            },
            {
              content: <Sparkles className="w-12 h-12 text-yellow-400/30" />,
              position: "top-32 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        {/* Pricing Cards */}
        <section className="max-w-[1440px] mx-auto w-[95%] px-5 pt-1 pb-4">
          {/* Billing Toggle */}
          <BillingIntervalToggle
            billingCycle={billingCycle}
            onToggle={setBillingCycle}
            savingsLabel="Save 50%"
            className="justify-end mb-6 px-13"
          />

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
                      <span className="inline-block px-3 py-1 bg-purple-100 text-purple-600 text-xs font-bold rounded-full mb-4">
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
