"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Users,
  ShieldCheck,
  Award,
  Star,
  CreditCard,
  Clock,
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

export function TrustIndicators() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section
      className="py-16 md:py-20 section-pastel-gradient"
      aria-label="Trust indicators"
    >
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
              <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center">
                <stat.icon className="w-6 h-6 text-[#CB0000]" />
              </div>
              <p className="font-heading text-2xl md:text-3xl font-bold text-[#070707]">
                {stat.value}
              </p>
              <p className="text-sm text-[#1a1a1a]/60 mt-1">{stat.label}</p>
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
              className="flex items-center gap-2 text-[#1a1a1a]/60"
            >
              <badge.icon className="w-5 h-5" />
              <span className="text-sm font-medium">{badge.label}</span>
            </div>
          ))}

          {/* Payment Icons */}
          <div className="flex items-center gap-2">
            <div className="bg-gray-100 rounded px-2 py-1 text-xs font-semibold text-gray-700">
              stripe
            </div>
            <div className="bg-gray-100 rounded px-2 py-1 text-xs font-bold">
              <span className="text-blue-600">Pay</span>
              <span className="text-blue-400">Pal</span>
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
  );
}
