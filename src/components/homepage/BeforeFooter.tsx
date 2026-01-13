"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { Button } from "@/components/ui/button";
import {
  Users,
  ShieldCheck,
  Award,
  Star,
  CreditCard,
  Clock,
  Lock,
  CrownIcon,
  ArrowRight,
} from "lucide-react";
import { staggerContainer, fadeInUp } from "./AnimationVariants";

interface TrustStat {
  icon: typeof Users;
  value: string;
  label: string;
}

const trustStats: TrustStat[] = [
  {
    icon: Users,
    value: "5,000+",
    label: "Happy Customers",
  },
  {
    icon: Star,
    value: "4.9/5",
    label: "Average Rating",
  },
  {
    icon: ShieldCheck,
    value: "100%",
    label: "Secure Checkout",
  },
  {
    icon: Award,
    value: "50+",
    label: "Premium Products",
  },
];

const trustBadges = [
  { icon: CreditCard, label: "Secure Payment" },
  { icon: Clock, label: "Instant Access" },
  { icon: ShieldCheck, label: "14-Day Guarantee" },
];

export function BeforeFooter() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <section className="relative z-10 border-t border-black/10 section-pastel-gradient">
      <MinimalOrbs />
      <div className="w-[95%] mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-16 md:py-20">
        <motion.div
          className="text-center max-w-3xl mx-auto"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] }}
        >
          {/* Headline */}
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold mb-3 tracking-tight">
            Ready to <span className="gradient-text">Kill the Chaos?</span>
          </h2>

          {/* Sub-headline */}
          <p className="text-[22px] text-black/60 max-w-4xl mx-auto mb-6">
            Stop browsing and start executing. Download the system, install the
            blueprint, and get back to work.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/pricing">
              <Button
                size="lg"
                className="bg-us-primary hover:bg-purple-600 border-2 border-us-primary hover:border-purple-600 text-white font-bold text-lg px-8 py-3 rounded-full group transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                Get Premium
                <CrownIcon className="w-5 h-5" />
              </Button>
            </Link>
            <Link href="/shop">
              <Button
                size="lg"
                className="bg-transparent hover:bg-transparent border-2 hover:border-us-primary border-purple-600 hover:text-us-primary text-purple-600 font-bold text-lg px-8 py-3 rounded-full group transition-all duration-300 shadow-lg hover:shadow-xl"
              >
                Explore Products
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
      <section className="pb-15 md:pb-20" aria-label="Trust indicators">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          {/* Stats Grid */}
          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8 mb-12"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.3 }}
            variants={staggerContainer}
          >
            {trustStats.map((stat, index) => (
              <motion.div
                key={index}
                variants={fadeInUp}
                className="glass-card rounded-2xl p-6 text-center hover:shadow-lg transition-shadow duration-300"
              >
                <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center">
                  <stat.icon className="w-6 h-6 text-us-primary" />
                </div>
                <p className="font-heading text-2xl md:text-3xl font-bold text-us-headline">
                  {stat.value}
                </p>
                <p className="text-sm text-(--us-body)/60 mt-1">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Trust Badges Row */}
          <motion.div
            className="flex flex-wrap items-center justify-center gap-6 md:gap-10"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            viewport={{ once: true, amount: 0.5 }}
            transition={{ delay: 0.3, duration: 0.5 }}
          >
            {trustBadges.map((badge, index) => (
              <div
                key={index}
                className="flex items-center gap-2 text-(--us-body)/60"
              >
                <badge.icon className="w-5 h-5" />
                <span className="text-sm font-medium">{badge.label}</span>
              </div>
            ))}

            {/* Payment Icons */}
            <div className="flex items-center gap-2">
              <div className=" px-2 py-1 text-xs font-semibold flex items-center gap-2 text-(--us-body)/60">
                <Lock className="w-4 h-4" />
                <span className="text-sm font-medium">
                  Secure Payments with
                </span>
              </div>
              <div className="bg-gray-100 rounded px-2 py-1 text-xs font-bold text-blue-600">
                VISA
              </div>
              <div className="bg-gray-100 rounded px-2 py-1 text-xs font-bold">
                <span className="text-red-500">●</span>
                <span className="text-yellow-500">●</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>
    </section>
  );
}
