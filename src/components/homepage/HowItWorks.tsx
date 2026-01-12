"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Search, ShoppingCart, Download, Rocket } from "lucide-react";
import { staggerContainer, fadeInUp } from "./AnimationVariants";
import { siteConfig } from "@/lib/site-config";

interface Step {
  number: string;
  icon: typeof Search;
  title: string;
  description: string;
  accent: string;
}

const steps: Step[] = [
  {
    number: "01",
    icon: Search,
    title: "Browse & Choose",
    description:
      "Explore our curated collection of premium digital products. Find exactly what you need to level up your business.",
    accent: "from-zh-primary to-[#FF6B6B]",
  },
  {
    number: "02",
    icon: ShoppingCart,
    title: "Secure Checkout",
    description:
      "Complete your purchase with our secure payment system. We accept all major cards and PayPal.",
    accent: "from-purple-600 to-[#9B4DFF]",
  },
  {
    number: "03",
    icon: Download,
    title: "Instant Download",
    description:
      "Get immediate access to your purchases. Download files directly to your device within seconds.",
    accent: "from-[#F5A623] to-[#FFD700]",
  },
  {
    number: "04",
    icon: Rocket,
    title: "Implement & Grow",
    description:
      "Apply proven systems and strategies to your business. Watch your productivity and results multiply.",
    accent: "from-[#4ECDC4] to-[#45B7D1]",
  },
];

export function HowItWorks() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section
      className="py-20 md:py-28 section-pastel-gradient relative overflow-hidden"
      aria-label="How it works"
    >
      {/* Background Decorative Elements */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="gradient-orb gradient-orb-mint w-[400px] h-[400px] top-20 -right-20" />
        <div className="gradient-orb gradient-orb-lavender w-[300px] h-[300px] bottom-20 -left-20" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-purple-600/10 text-purple-600 text-sm font-semibold mb-4">
            Simple Process
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-zh-headline mb-6">
            From Zero to Hero in
            <br />
            <span className="gradient-text">Four Simple Steps</span>
          </h2>
          <p className="text-lg text-(--zh-body)/70">
            Getting started with {siteConfig.name} is quick and easy.
            Here&apos;s how to unlock your potential.
          </p>
        </motion.div>

        {/* Steps Grid */}
        <motion.div
          className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8"
          initial={shouldAnimate ? "hidden" : undefined}
          whileInView={shouldAnimate ? "visible" : undefined}
          viewport={{ once: true, amount: 0.1 }}
          variants={staggerContainer}
        >
          {steps.map((step, index) => (
            <motion.div
              key={index}
              variants={fadeInUp}
              className="relative group"
            >
              {/* Connector Line (hidden on mobile and last item) */}
              {index < steps.length - 1 && (
                <div className="hidden lg:block absolute top-16 left-[60%] w-[calc(100%-30px)] h-0.5 bg-linear-to-r from-gray-200 to-gray-100" />
              )}

              <div className="glass-card-strong rounded-2xl p-6 md:p-8 h-full hover:shadow-xl transition-all duration-300">
                {/* Step Number */}
                <div
                  className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-linear-to-br ${step.accent} text-white font-heading font-bold text-lg mb-5 group-hover:scale-110 transition-transform duration-300`}
                >
                  {step.number}
                </div>

                {/* Icon */}
                <div className="w-12 h-12 mb-4 text-zh-headline/80">
                  <step.icon className="w-full h-full" strokeWidth={1.5} />
                </div>

                {/* Content */}
                <h3 className="font-heading text-xl font-bold text-zh-headline mb-3">
                  {step.title}
                </h3>
                <p className="text-(--zh-body)/60 leading-relaxed">
                  {step.description}
                </p>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
