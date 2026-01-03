"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Sparkles, BoxesIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  fadeInUp,
  staggerContainer,
  pulseAnimation,
  springConfig,
} from "./AnimationVariants";

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section
      className="relative min-h-[90vh] flex items-center overflow-hidden"
      aria-label="Hero section"
    >
      {/* Gradient Background Orbs */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Top Left Orb - Pink */}
        <motion.div
          className="gradient-orb gradient-orb-pink w-[500px] h-[500px] -top-20 -left-40"
          initial={shouldAnimate ? "initial" : undefined}
          animate={shouldAnimate ? "animate" : undefined}
          variants={pulseAnimation}
        />
        {/* Top Right Orb - Lavender */}
        <motion.div
          className="gradient-orb gradient-orb-lavender w-[600px] h-[600px] -top-40 right-0"
          initial={shouldAnimate ? "initial" : undefined}
          animate={shouldAnimate ? "animate" : undefined}
          variants={pulseAnimation}
          style={{ animationDelay: "2s" }}
        />
        {/* Bottom Left Orb - Sky */}
        <motion.div
          className="gradient-orb gradient-orb-sky w-[400px] h-[400px] bottom-20 left-1/4"
          initial={shouldAnimate ? "initial" : undefined}
          animate={shouldAnimate ? "animate" : undefined}
          variants={pulseAnimation}
          style={{ animationDelay: "1s" }}
        />
        {/* Bottom Right Orb - Peach */}
        <motion.div
          className="gradient-orb gradient-orb-peach w-[450px] h-[450px] -bottom-20 right-1/4"
          initial={shouldAnimate ? "initial" : undefined}
          animate={shouldAnimate ? "animate" : undefined}
          variants={pulseAnimation}
          style={{ animationDelay: "3s" }}
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 w-[95%] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-32">
        <motion.div
          className="text-center"
          initial={shouldAnimate ? "hidden" : undefined}
          animate={shouldAnimate ? "visible" : undefined}
          variants={staggerContainer}
        >
          {/* Badge */}
          <motion.div variants={fadeInUp} className="inline-block mb-6">
            <span className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-card text-sm font-medium text-[#070707]">
              <Sparkles className="w-4 h-4 text-[#F5A623]" />
              Premium Digital Resources for Entrepreneurs
            </span>
          </motion.div>

          {/* Main Headline */}
          <motion.h1
            variants={fadeInUp}
            className="font-heading font-bold text-[#070707] leading-[1.1] mb-6"
          >
            <div className="flex flex-col items-center gap-2.5">
              <span className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl">
                Eliminate Complexity.
              </span>
              <span className="gradient-text text-4xl sm:text-5xl md:text-6xl lg:text-7xl">
                Accelerate Growth.
              </span>
            </div>
          </motion.h1>

          {/* Subheadline */}
          <motion.p
            variants={fadeInUp}
            className="text-lg sm:text-xl md:text-2xl text-[#1a1a1a]/70 max-w-5xl mx-auto mb-10 leading-relaxed"
          >
            Digital products and battle-tested systems that transform
            overwhelmed entrepreneurs into systematic operators who execute
            smarter and grow faster.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            variants={fadeInUp}
            className="flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link href="/shop">
              <Button
                size="lg"
                className="bg-[#CB0000] hover:bg-[#6900FF] border-2 border-[#CB0000] hover:border-[#6900FF] text-white font-bold text-lg px-8 py-3 rounded-full group transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                Explore Products
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
            <Link href="/bundles">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-[#070707] text-[#070707] hover:bg-[#070707] hover:text-white font-semibold text-lg px-8 py-3 rounded-full transition-all duration-300"
              >
                Explore Bundles
                <BoxesIcon className="w-5 h-5" />
              </Button>
            </Link>
          </motion.div>

          {/* Trust Micro-Badge */}
          <motion.div
            variants={fadeInUp}
            className="mt-12 flex items-center justify-center gap-6 text-sm text-[#1a1a1a]/60"
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              <span>Instant Digital Delivery</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              <span>Secure Checkout</span>
            </div>
            <div className="hidden sm:flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              <span>14-Day Money Back</span>
            </div>
          </motion.div>
        </motion.div>

        {/* Glass Card Feature Preview (optional decorative element) */}
        <motion.div
          className="mt-16 md:mt-24 max-w-3xl mx-auto"
          initial={shouldAnimate ? { opacity: 0, y: 60 } : undefined}
          animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          transition={{ ...springConfig, delay: 0.6 }}
        >
          <div className="glass-card-strong rounded-3xl p-8 md:p-12 text-center">
            <div className="flex items-center justify-center gap-8 flex-wrap">
              <div>
                <p className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                  5,000+
                </p>
                <p className="text-sm text-[#1a1a1a]/60 mt-1">
                  Entrepreneurs Served
                </p>
              </div>
              <div className="hidden sm:block w-px h-12 bg-gray-200" />
              <div>
                <p className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                  50+
                </p>
                <p className="text-sm text-[#1a1a1a]/60 mt-1">
                  Premium Products
                </p>
              </div>
              <div className="hidden sm:block w-px h-12 bg-gray-200" />
              <div>
                <p className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                  4.9★
                </p>
                <p className="text-sm text-[#1a1a1a]/60 mt-1">Average Rating</p>
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Subtle Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-white to-transparent pointer-events-none" />
    </section>
  );
}
