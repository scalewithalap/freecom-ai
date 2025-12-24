"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { useSearchParams, useRouter } from "next/navigation";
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
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
      </div>
    );
  }

  if (!upsell) {
    router.push(`/success?orderId=${orderId}`);
    return null;
  }

  return (
    <div className="min-h-screen bg-linear-to-b from-gray-50 to-white">
      {/* Urgency Bar */}
      <div className="bg-[#070707] text-white py-3 px-4">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-4">
          <Clock className="w-5 h-5 text-[#F5A623]" />
          <span className="font-medium">
            This exclusive offer expires in{" "}
            <span className="text-[#CB0000] font-bold">
              {formatTime(countdown)}
            </span>
          </span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
            <Check className="w-4 h-4" />
            Order Confirmed!
          </div>
          <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-4">
            Wait! Don&apos;t Miss This One-Time Offer
          </h1>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            {upsell.headline}
          </p>
        </div>

        {/* Upsell Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden mb-8">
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
              <div className="absolute top-4 left-4 bg-[#CB0000] text-white px-4 py-2 rounded-full font-bold text-lg">
                {upsell.discount_percent}% OFF
              </div>
            </div>

            {/* Content */}
            <div className="md:w-1/2 p-6 md:p-8 flex flex-col justify-center">
              <h2 className="font-heading text-2xl font-bold text-[#070707] mb-4">
                {upsell.name}
              </h2>
              <p className="text-gray-600 mb-6">{upsell.description}</p>

              {/* Price */}
              <div className="flex items-center gap-4 mb-6">
                <span className="text-4xl font-bold text-[#CB0000]">
                  ${upsell.upsell_price.toFixed(2)}
                </span>
                <span className="text-xl text-gray-400 line-through">
                  ${upsell.original_price.toFixed(2)}
                </span>
              </div>

              {/* Benefits */}
              <div className="space-y-2 mb-8">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Zap className="w-4 h-4 text-[#F5A623]" />
                  Instant digital delivery
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Shield className="w-4 h-4 text-green-600" />
                  30-day money-back guarantee
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Gift className="w-4 h-4 text-[#6900FF]" />
                  Exclusive one-time offer
                </div>
              </div>

              {/* CTA */}
              <Button
                onClick={handleAccept}
                disabled={processing}
                className="w-full bg-[#CB0000] hover:bg-[#A50000] text-white py-6 text-lg font-bold rounded-xl"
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
                className="mt-4 text-sm text-gray-500 hover:text-gray-700 underline"
              >
                No thanks, I&apos;ll pass on this offer
              </button>
            </div>
          </div>
        </div>

        {/* Trust Elements */}
        <div className="flex items-center justify-center gap-8 text-sm text-gray-500">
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
    </div>
  );
}

export default function UpsellPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
        </div>
      }
    >
      <UpsellContent />
    </Suspense>
  );
}
