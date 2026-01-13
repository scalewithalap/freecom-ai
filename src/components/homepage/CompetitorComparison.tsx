"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";
import { staggerContainer, fadeInUp } from "./AnimationVariants";
import { siteConfig } from "@/lib/site-config";

interface ComparisonRow {
  category: string;
  ourBrand: string | boolean;
  competitors: string | boolean;
}

const comparisonData: ComparisonRow[] = [
  {
    category: "Instant Digital Delivery",
    ourBrand: true,
    competitors: "Often delayed",
  },
  {
    category: "Premium Quality Content",
    ourBrand: true,
    competitors: "Varies widely",
  },
  {
    category: "Expert-Curated Products",
    ourBrand: true,
    competitors: "Mixed quality",
  },
  {
    category: "Regular Updates Included",
    ourBrand: true,
    competitors: false,
  },
  {
    category: "14-Day Money-Back Guarantee",
    ourBrand: true,
    competitors: "Rarely offered",
  },
  {
    category: "Priority Support",
    ourBrand: "24hr response",
    competitors: "3-5 days",
  },
  {
    category: "Subscriber Discounts",
    ourBrand: "10% on everything",
    competitors: false,
  },
  {
    category: "Community Access",
    ourBrand: true,
    competitors: "Extra cost",
  },
];

export function CompetitorComparison() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  const renderValue = (value: string | boolean, isOurBrand: boolean) => {
    if (typeof value === "boolean") {
      return value ? (
        <div
          className={`w-8 h-8 rounded-full flex items-center justify-center ${
            isOurBrand ? "bg-green-100" : "bg-gray-100"
          }`}
        >
          {value ? (
            <Check
              className={`w-5 h-5 ${
                isOurBrand ? "text-green-600" : "text-gray-400"
              }`}
            />
          ) : (
            <X className="w-5 h-5 text-gray-400" />
          )}
        </div>
      ) : (
        <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center">
          <X className="w-5 h-5 text-red-400" />
        </div>
      );
    }

    return (
      <span
        className={`text-sm font-medium ${
          isOurBrand ? "text-green-700" : "text-gray-500"
        }`}
      >
        {value}
      </span>
    );
  };

  return (
    <section
      className="py-20 md:py-28 section-pastel-gradient"
      aria-label="Competitor comparison"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-12"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-us-primary/10 text-us-primary text-sm font-semibold mb-4">
            Why Choose Us
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-us-headline mb-6">
            The {siteConfig.name}
            <br />
            <span className="gradient-text">Difference</span>
          </h2>
          <p className="text-lg text-(--us-body)/70">
            See how we stack up against typical digital product marketplaces.
          </p>
        </motion.div>

        {/* Comparison Table */}
        <motion.div
          className="glass-card-strong rounded-2xl overflow-hidden"
          initial={shouldAnimate ? "hidden" : undefined}
          whileInView={shouldAnimate ? "visible" : undefined}
          viewport={{ once: true, amount: 0.1 }}
          variants={staggerContainer}
        >
          {/* Table Header */}
          <div className="grid grid-cols-3 bg-linear-to-r from-us-headline to-us-body text-white">
            <div className="p-4 md:p-6 font-semibold">Features</div>
            <div className="p-4 md:p-6 text-center font-semibold bg-linear-to-b from-us-primary/20 to-transparent">
              <span className="text-us-primary font-bold">
                {siteConfig.name}
              </span>
            </div>
            <div className="p-4 md:p-6 text-center font-semibold text-white/70">
              Others
            </div>
          </div>

          {/* Table Rows */}
          {comparisonData.map((row, index) => (
            <motion.div
              key={index}
              variants={fadeInUp}
              className={`grid grid-cols-3 ${
                index % 2 === 0 ? "bg-white" : "bg-gray-50/50"
              } border-b border-gray-100 last:border-0`}
            >
              <div className="p-4 md:p-6 text-us-headline font-medium">
                {row.category}
              </div>
              <div className="p-4 md:p-6 flex items-center justify-center bg-green-50/30">
                {renderValue(row.ourBrand, true)}
              </div>
              <div className="p-4 md:p-6 flex items-center justify-center">
                {renderValue(row.competitors, false)}
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
