"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  Check,
  Clock,
  Shield,
  Zap,
  ArrowRight,
  Loader2,
  Gift,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface UpsellProduct {
  id: string;
  name: string;
  description: string;
  image_url: string;
  original_price: number;
  upsell_price: number;
  discount_percent: number;
  headline: string;
}

function UpsellContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("orderId");
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const [upsell, setUpsell] = useState<UpsellProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [countdown, setCountdown] = useState(300); // 5 minutes

  const fetchUpsell = useCallback(async () => {
    if (!orderId) return;
    try {
      const res = await fetch(`/api/checkout/upsell?orderId=${orderId}`);
      if (res.ok) {
        const data = await res.json();
        setUpsell(data.upsell);
      }
    } catch (error) {
      console.error("Failed to fetch upsell:", error);
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    if (orderId) {
      fetchUpsell();
    }
  }, [orderId, fetchUpsell]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push(`/success?orderId=${orderId}`);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [orderId, router]);

  const handleAccept = async () => {
    if (!upsell || !orderId) return;

    setProcessing(true);
    try {
      const res = await fetch("/api/checkout/upsell", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId,
          productId: upsell.id,
          price: upsell.upsell_price,
        }),
      });

      if (res.ok) {
        toast.success("Added to your order!");
        router.push(`/success?orderId=${orderId}&upsell=accepted`);
      } else {
        toast.error("Failed to process. Please try again.");
      }
    } catch (error) {
      console.error("Upsell error:", error);
      toast.error("An error occurred");
    } finally {
      setProcessing(false);
    }
  };

  const handleDecline = () => {
    router.push(`/success?orderId=${orderId}`);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen glass-page-section relative flex items-center justify-center">
          <HeroOrbs />
          <div className="relative z-10 glass-content-card p-12">
            <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!upsell) {
    router.push(`/success?orderId=${orderId}`);
    return null;
  }

  return (
    <>
      <Header />
      <main className="min-h-screen glass-page-section relative pt-24 pb-20">
        <HeroOrbs />
        {/* Urgency Bar */}
        <div className="fixed top-20 left-0 right-0 z-40 bg-zh-headline text-white py-3 px-4">
          <div className="max-w-4xl mx-auto flex items-center justify-center gap-4">
            <Clock className="w-5 h-5 text-[#F5A623]" />
            <span className="font-medium">
              This exclusive offer expires in{" "}
              <span className="text-zh-primary font-bold">
                {formatTime(countdown)}
              </span>
            </span>
          </div>
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 py-12 pt-20">
          {/* Header */}
          <motion.div
            className="text-center mb-10"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="inline-flex items-center gap-2 bg-linear-to-r from-green-100 to-green-50 text-green-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
              <Check className="w-4 h-4" />
              Order Confirmed!
            </div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold text-zh-headline mb-4">
              Wait! Don&apos;t Miss This One-Time Offer
            </h1>
            <p className="text-(--zh-body)/60 text-lg max-w-2xl mx-auto">
              {upsell.headline}
            </p>
          </motion.div>

          {/* Upsell Card */}
          <motion.div
            className="glass-content-card overflow-hidden mb-8"
            initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="md:flex">
              {/* Image */}
              <div className="relative md:w-1/2 aspect-square md:aspect-auto">
                <Image
                  src={upsell.image_url}
                  alt={upsell.name}
                  fill
                  className="object-cover"
                />
                {/* Discount Badge */}
                <div className="absolute top-4 left-4 bg-zh-primary text-white px-4 py-2 rounded-full font-bold text-lg">
                  {upsell.discount_percent}% OFF
                </div>
              </div>

              {/* Content */}
              <div className="md:w-1/2 p-6 md:p-8 flex flex-col justify-center">
                <h2 className="font-heading text-2xl font-bold text-zh-headline mb-4">
                  {upsell.name}
                </h2>
                <p className="text-(--zh-body)/60 mb-6">{upsell.description}</p>

                {/* Price */}
                <div className="flex items-center gap-4 mb-6">
                  <span className="text-4xl font-bold text-zh-primary">
                    ${upsell.upsell_price.toFixed(2)}
                  </span>
                  <span className="text-xl text-(--zh-body)/40 line-through">
                    ${upsell.original_price.toFixed(2)}
                  </span>
                </div>

                {/* Benefits */}
                <div className="space-y-2 mb-8">
                  <div className="flex items-center gap-2 text-sm text-(--zh-body)/60">
                    <Zap className="w-4 h-4 text-[#F5A623]" />
                    Instant digital delivery
                  </div>
                  <div className="flex items-center gap-2 text-sm text-(--zh-body)/60">
                    <Shield className="w-4 h-4 text-green-600" />
                    30-day money-back guarantee
                  </div>
                  <div className="flex items-center gap-2 text-sm text-(--zh-body)/60">
                    <Gift className="w-4 h-4 text-purple-600" />
                    Exclusive one-time offer
                  </div>
                </div>

                {/* CTA */}
                <Button
                  onClick={handleAccept}
                  disabled={processing}
                  className="w-full bg-zh-primary hover:bg-[#A50000] text-white py-6 text-lg font-bold rounded-xl"
                >
                  {processing ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <>
                      YES! Add to My Order
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>

                {/* Decline */}
                <button
                  onClick={handleDecline}
                  className="mt-4 text-sm text-(--zh-body)/50 hover:text-(--zh-body)/70 underline"
                >
                  No thanks, I&apos;ll pass on this offer
                </button>
              </div>
            </div>
          </motion.div>

          {/* Trust Elements */}
          <div className="flex items-center justify-center gap-8 text-sm text-(--zh-body)/50">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Secure Checkout
            </div>
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4" />
              Satisfaction Guaranteed
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function UpsellPage() {
  return (
    <Suspense
      fallback={
        <>
          <Header />
          <main className="min-h-screen glass-page-section relative flex items-center justify-center">
            <HeroOrbs />
            <div className="relative z-10 glass-content-card p-12">
              <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
            </div>
          </main>
          <Footer />
        </>
      }
    >
      <UpsellContent />
    </Suspense>
  );
}
