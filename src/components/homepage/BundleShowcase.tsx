"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Gift, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BundleCard } from "@/components/products/BundleCard";
import { staggerContainer, cardReveal } from "./AnimationVariants";

interface BundleProduct {
  id: string;
  name: string;
  image_url: string | null;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  price: number;
  image_url: string | null;
  paddle_price_id: string | null;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
  featured: boolean;
  is_subscriber_exclusive?: boolean;
}

export function BundleShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubscriber, setIsSubscriber] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    fetchBundles();
    fetchSubscription();
  }, []);

  const fetchBundles = async () => {
    try {
      const res = await fetch("/api/bundles?featured=true&limit=4");
      if (res.ok) {
        const data = await res.json();
        setBundles(data.bundles || []);
      }
    } catch (error) {
      console.error("Error fetching bundles:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscription = async () => {
    try {
      const res = await fetch("/api/subscription");
      if (res.ok) {
        const data = await res.json();
        setIsSubscriber(data.isSubscriber || false);
      }
    } catch {
      // Ignore subscription fetch errors
    }
  };

  const shouldAnimate = isMounted && !prefersReducedMotion;

  // Don't render section if no bundles
  if (!loading && bundles.length === 0) {
    return null;
  }

  return (
    <section
      className="py-20 md:py-28 section-light-gradient"
      aria-label="Product bundles"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-100 text-green-700 text-sm font-semibold mb-4">
            <Gift className="w-4 h-4" />
            Save More with Bundles
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-zh-headline mb-6">
            Curated Bundles for
            <br />
            <span className="gradient-text">Maximum Value</span>
          </h2>
          <p className="text-lg text-(--zh-body)/70">
            Get more for less with our carefully curated product bundles.
            Designed to give you everything you need at unbeatable prices.
          </p>
        </motion.div>

        {/* Bundles Grid - 4 columns on desktop */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-zh-primary animate-spin" />
          </div>
        ) : (
          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {bundles.map((bundle) => (
              <motion.div key={bundle.id} variants={cardReveal}>
                <BundleCard
                  bundle={bundle}
                  variant="featured"
                  isSubscriber={isSubscriber}
                />
              </motion.div>
            ))}
          </motion.div>
        )}

        {/* View All CTA */}
        <motion.div
          className="text-center mt-12"
          initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.3 }}
        >
          <Link href="/bundles">
            <Button
              variant="outline"
              size="lg"
              className="border-2 border-zh-headline text-zh-headline hover:bg-zh-headline hover:text-white font-bold px-8 py-6 rounded-full group"
            >
              View All Bundles
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
