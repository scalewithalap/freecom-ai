"use client";

import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  Download,
  Zap,
  BookOpen,
  RefreshCw,
  Headphones,
  Users,
  Shield,
  Crown,
  Rocket,
} from "lucide-react";
import { staggerContainer, cardReveal } from "./AnimationVariants";
import { siteConfig } from "@/lib/site-config";

interface Feature {
  icon: typeof Download;
  title: string;
  description: string;
  gradient: string;
}

const features: Feature[] = [
  {
    icon: Download,
    title: "Instant Digital Delivery",
    description:
      "Get immediate access to your purchases. Download and start using within seconds.",
    gradient: "from-us-primary/10 to-[#FF6B6B]/10",
  },
  {
    icon: BookOpen,
    title: "Expert-Curated Content",
    description:
      "Every product is crafted by industry experts with real-world experience.",
    gradient: "from-purple-600/10 to-[#9B4DFF]/10",
  },
  {
    icon: Zap,
    title: "Action-Ready Templates",
    description:
      "Skip the setup. Our templates are ready to use and customize for your needs.",
    gradient: "from-[#F5A623]/10 to-[#FFD700]/10",
  },
  {
    icon: RefreshCw,
    title: "Lifetime Updates",
    description:
      "Purchased products receive free updates as we improve and expand content.",
    gradient: "from-[#4ECDC4]/10 to-[#45B7D1]/10",
  },
  {
    icon: Headphones,
    title: "Priority Support",
    description:
      "Premium members get priority access to our support team within 24 hours.",
    gradient: "from-[#FF6B6B]/10 to-[#C56CD6]/10",
  },
  {
    icon: Users,
    title: "Community Access",
    description:
      "Join a community of like-minded entrepreneurs sharing wins and strategies.",
    gradient: "from-[#45B7D1]/10 to-[#4ECDC4]/10",
  },
  {
    icon: Shield,
    title: "Secure Checkout",
    description:
      "All transactions are encrypted and processed securely. Your data is always protected.",
    gradient: "from-[#4CAF50]/10 to-[#8BC34A]/10",
  },
  {
    icon: Crown,
    title: "Premium Exclusives",
    description:
      "Subscribers unlock exclusive products and early access to new releases.",
    gradient: "from-[#9B4DFF]/10 to-purple-600/10",
  },
  {
    icon: Rocket,
    title: "Growth-Focused",
    description:
      "Every resource is designed to accelerate your business growth and efficiency.",
    gradient: "from-us-primary/10 to-purple-600/10",
  },
];

export function FeaturesGrid() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section className="py-20 md:py-28 bg-white" aria-label="Features">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 rounded-full bg-us-primary/10 text-us-primary text-sm font-semibold mb-4">
            Why {siteConfig.name}?
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-us-headline mb-6">
            Everything You Need to
            <br />
            <span className="gradient-text">Execute Smarter</span>
          </h2>
          <p className="text-lg text-(--us-body)/70">
            Premium digital resources designed to eliminate complexity, save
            time, and accelerate your business growth.
          </p>
        </motion.div>

        {/* Features Grid */}
        <motion.div
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
          initial={shouldAnimate ? "hidden" : undefined}
          whileInView={shouldAnimate ? "visible" : undefined}
          viewport={{ once: true, amount: 0.1 }}
          variants={staggerContainer}
        >
          {features.map((feature, index) => (
            <motion.div
              key={index}
              variants={cardReveal}
              className="group glass-card rounded-2xl p-6 md:p-8 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
            >
              <div
                className={`w-14 h-14 rounded-2xl bg-linear-to-br ${feature.gradient} flex items-center justify-center mb-5 group-hover:scale-110 transition-transform duration-300`}
              >
                <feature.icon className="w-7 h-7 text-us-headline" />
              </div>
              <h3 className="font-heading text-xl font-bold text-us-headline mb-3">
                {feature.title}
              </h3>
              <p className="text-(--us-body)/60 leading-relaxed">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
