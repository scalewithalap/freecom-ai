"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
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
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { usePaddle } from "@/components/providers/paddle-provider";
import { useUser } from "@clerk/nextjs";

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

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">(
    "yearly"
  );
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const { openCheckout } = usePaddle();
  const { user, isSignedIn } = useUser();

  // Fetch subscription plans
  useEffect(() => {
    fetch("/api/subscription/plans")
      .then((res) => res.json())
      .then((data) => {
        if (data.plans) {
          setPlans(data.plans);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const monthlyPlan = plans.find((p) => p.billingInterval === "month");
  const yearlyPlan = plans.find((p) => p.billingInterval === "year");
  const currentPlan = billingCycle === "monthly" ? monthlyPlan : yearlyPlan;

  // Calculate yearly savings
  const yearlySavings =
    monthlyPlan && yearlyPlan
      ? (monthlyPlan.price * 12 - yearlyPlan.price).toFixed(0)
      : "40";

  const handleSubscribe = async (plan: Plan) => {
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

  // Feature comparison data
  const features = [
    { name: "Access to all products", free: true, premium: true },
    { name: "10% discount on all purchases", free: false, premium: true },
    { name: "Exclusive premium-only products", free: false, premium: true },
    { name: "Early access to new releases", free: false, premium: true },
    { name: "Priority customer support", free: false, premium: true },
    { name: "Member-only community access", free: false, premium: true },
    { name: "Monthly exclusive content drops", free: false, premium: true },
    { name: "Cancel anytime", free: false, premium: true },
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
        "Priority support is the real MVP. Got a response in under an hour when I needed help. That's unheard of.",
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
      question: "What payment methods do you accept?",
      answer:
        "We accept all major credit cards, PayPal, and Apple Pay through our secure payment processor, Paddle.",
    },
    {
      question: "Is there a free trial?",
      answer:
        "We don't offer a free trial, but you can cancel within 14 days for a full refund if the subscription isn't right for you.",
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
        <section className="bg-linear-to-br from-[#0B0B0B] via-gray-900 to-[#0B0B0B] py-20 relative overflow-hidden">
          <div className="absolute inset-0">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#6900FF]/20 rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-[#CB0000]/20 rounded-full blur-3xl" />
          </div>
          <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full mb-6">
              <Crown className="w-4 h-4 text-[#F5A623]" />
              <span className="text-white/90 text-sm font-medium">
                Zero Headache Premium
              </span>
            </div>
            <h1 className="font-heading text-4xl md:text-6xl font-bold text-white mb-6">
              Unlock Your
              <br />
              <span className="bg-linear-to-r from-[#CB0000] to-[#FF6B6B] bg-clip-text text-transparent">
                Full Potential
              </span>
            </h1>
            <p className="text-xl text-white/70 max-w-2xl mx-auto mb-8">
              Get exclusive access, lifetime discounts, and premium-only
              products. One subscription, unlimited value.
            </p>

            {/* Billing Toggle */}
            <div className="inline-flex items-center bg-white/10 backdrop-blur-sm rounded-full p-1">
              <button
                onClick={() => setBillingCycle("monthly")}
                className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all ${
                  billingCycle === "monthly"
                    ? "bg-white text-[#070707]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                Monthly
              </button>
              <button
                onClick={() => setBillingCycle("yearly")}
                className={`px-6 py-2.5 rounded-full text-sm font-semibold transition-all flex items-center gap-2 ${
                  billingCycle === "yearly"
                    ? "bg-white text-[#070707]"
                    : "text-white/70 hover:text-white"
                }`}
              >
                Yearly
                <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
                  Save ${yearlySavings}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Pricing Cards */}
        <section className="py-16 bg-gray-50">
          <div className="max-w-5xl mx-auto px-4">
            {loading ? (
              <div className="flex justify-center py-16">
                <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin" />
              </div>
            ) : (
              <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                {/* Free Tier */}
                <div className="bg-white rounded-3xl shadow-lg border border-gray-200 overflow-hidden">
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
                        { text: "Early access to releases", included: false },
                      ].map((feature, i) => (
                        <li key={i} className="flex items-center gap-3">
                          {feature.included ? (
                            <div className="w-5 h-5 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                              <Check className="w-3 h-3 text-green-600" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 bg-gray-100 rounded-full flex items-center justify-center flex-shrink-0">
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
                </div>

                {/* Premium Tier */}
                {currentPlan ? (
                  <div className="bg-white rounded-3xl shadow-2xl border-2 border-[#6900FF] overflow-hidden relative">
                    {/* Popular badge */}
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
                      {billingCycle === "monthly" && (
                        <p className="text-gray-500 text-sm mb-4">
                          Switch to yearly and save ${yearlySavings}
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
                            included: true,
                            highlight: true,
                          },
                          {
                            text: `${currentPlan.discountPercent}% off all products`,
                            included: true,
                          },
                          {
                            text: "Access to premium-only products",
                            included: true,
                          },
                          {
                            text: "Early access to new releases",
                            included: true,
                          },
                          { text: "Priority customer support", included: true },
                          { text: "Cancel anytime", included: true },
                        ].map((feature, i) => (
                          <li key={i} className="flex items-center gap-3">
                            <div
                              className={`w-5 h-5 ${feature.highlight ? "bg-[#6900FF]" : "bg-green-100"} rounded-full flex items-center justify-center flex-shrink-0`}
                            >
                              <Check
                                className={`w-3 h-3 ${feature.highlight ? "text-white" : "text-green-600"}`}
                              />
                            </div>
                            <span
                              className={`${feature.highlight ? "font-semibold text-[#6900FF]" : "text-gray-700"}`}
                            >
                              {feature.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white rounded-3xl shadow-lg border border-gray-200 p-8 flex items-center justify-center">
                    <p className="text-gray-500">Premium plan unavailable</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Feature Comparison */}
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
              {/* Header */}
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

              {/* Rows */}
              {features.map((feature, index) => (
                <div
                  key={index}
                  className={`grid grid-cols-3 ${
                    index % 2 === 0 ? "bg-white" : "bg-gray-50"
                  }`}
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

        {/* Testimonials */}
        <section className="py-20 bg-gray-50">
          <div className="max-w-[1200px] mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                Loved by Subscribers
              </h2>
              <p className="text-gray-600">
                Join thousands of entrepreneurs who chose Premium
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
                    "Get immediate access to all premium features and products the moment you subscribe.",
                },
                {
                  icon: Shield,
                  title: "Risk-Free",
                  description:
                    "14-day money-back guarantee. If you're not happy, we'll refund you. No questions asked.",
                },
                {
                  icon: Crown,
                  title: "Lifetime Savings",
                  description:
                    "Your 10% discount applies to every future purchase for as long as you're subscribed.",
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
                Everything you need to know about Premium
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
        <section className="py-20 bg-[#070707]">
          <div className="max-w-3xl mx-auto px-4 text-center">
            <Crown className="w-12 h-12 text-[#F5A623] mx-auto mb-6" />
            <h2 className="font-heading text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to Go Premium?
            </h2>
            <p className="text-white/70 text-lg mb-8">
              Join today and start saving on every purchase. Cancel anytime,
              keep your purchases forever.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Button
                onClick={() => currentPlan && handleSubscribe(currentPlan)}
                className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold text-lg px-8 py-6 rounded-full"
                disabled={!currentPlan || subscribing}
              >
                {subscribing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Start Premium for ${currentPlan?.price}/
                    {billingCycle === "yearly" ? "year" : "month"}
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
              <Link href="/shop">
                <Button
                  variant="outline"
                  className="border-white/20 text-white hover:bg-white/10 font-semibold px-8 py-6 rounded-full"
                >
                  Browse Products First
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
