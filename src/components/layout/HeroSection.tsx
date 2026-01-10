"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { type LucideIcon } from "lucide-react";
import { useTopBar } from "@/contexts/TopBarContext";

interface HeroSectionProps {
  /** Icon displayed in the hero */
  icon?: LucideIcon;
  /** Main title text */
  title: string;
  /** Optional gradient-styled portion of title */
  gradientTitle?: string;
  /** Subtitle / description text */
  subtitle?: string;
  /** Optional call-to-action button or other content */
  children?: React.ReactNode;
  /** Visual style variant */
  variant?: "default" | "centered" | "split";
  /** Size variant */
  size?: "sm" | "md" | "lg";
}

const textReveal: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0 },
};

const iconFloat: Variants = {
  hidden: { opacity: 0, scale: 0.8, rotate: -10 },
  visible: {
    opacity: 1,
    scale: 1,
    rotate: 0,
    transition: { type: "spring", stiffness: 200, damping: 15 },
  },
};

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1,
    },
  },
};

export function HeroSection({
  icon: Icon,
  title,
  gradientTitle,
  subtitle,
  children,
  variant = "default",
  size = "md",
}: HeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;
  const { isTopBarVisible } = useTopBar();

  const sizeClasses = {
    sm: "py-12 md:pt-16 md:pb-20",
    md: "py-16 md:pt-28 md:pb-24",
    lg: "py-20 md:pt-32 md:pb-26",
  };

  const titleSizeClasses = {
    sm: "text-3xl md:text-4xl",
    md: "text-4xl md:text-5xl lg:text-6xl",
    lg: "text-5xl md:text-6xl lg:text-7xl",
  };

  const isCentered = variant === "centered";

  return (
    <section
      className={`relative z-10 ${sizeClasses[size]} overflow-hidden transition-all duration-300 ${isTopBarVisible ? "mt-30" : "mt-18"}`}
    >
      {/* Decorative Background Elements */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {/* Main gradient glow */}
        <motion.div
          className="absolute -top-1/2 left-1/2 -translate-x-1/2 w-[800px] h-[800px] rounded-full bg-linear-to-br from-zh-primary/15 via-purple-600/10 to-transparent blur-3xl"
          initial={shouldAnimate ? { opacity: 0, scale: 0.8 } : undefined}
          animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
        {/* Secondary accent orb */}
        <motion.div
          className="absolute top-1/4 -right-20 w-[400px] h-[400px] rounded-full bg-linear-to-tl from-purple-600/10 via-pink-500/5 to-transparent blur-2xl"
          initial={shouldAnimate ? { opacity: 0, x: 50 } : undefined}
          animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
          transition={{ duration: 1, delay: 0.3 }}
        />
        {/* Subtle grid pattern */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(to right, var(--zh-primary) 1px, transparent 1px), linear-gradient(to bottom, var(--zh-primary) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
          }}
        />
      </div>

      <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto">
        <motion.div
          className={`${isCentered ? "text-center mx-auto max-w-4xl" : ""}`}
          variants={shouldAnimate ? containerVariants : undefined}
          initial="hidden"
          animate="visible"
        >
          {/* Icon */}
          {Icon && (
            <motion.div
              className={`mb-6 ${isCentered ? "flex justify-center" : ""}`}
              variants={shouldAnimate ? iconFloat : undefined}
            >
              <div className="relative">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-linear-to-br from-zh-primary to-purple-600 flex items-center justify-center shadow-xl shadow-zh-primary/20">
                  <Icon className="w-8 h-8 md:w-10 md:h-10 text-white" />
                </div>
                {/* Decorative ring */}
                <div className="absolute -inset-2 rounded-3xl border border-zh-primary/20 -z-10" />
                <div className="absolute -inset-4 rounded-3xl border border-zh-primary/10 -z-20" />
              </div>
            </motion.div>
          )}

          {/* Title */}
          <motion.h1
            className={`font-heading font-black text-zh-headline ${titleSizeClasses[size]} leading-tight tracking-tight mb-1.5`}
            variants={shouldAnimate ? textReveal : undefined}
          >
            {title}
            {gradientTitle && (
              <>
                {" "}
                <span className="gradient-text bg-clip-text text-transparent">
                  {gradientTitle}
                </span>
              </>
            )}
          </motion.h1>

          {/* Subtitle */}
          {subtitle && (
            <motion.p
              className={`text-lg md:text-xl text-gray-600 leading-relaxed ${isCentered ? "max-w-3xl mx-auto" : "max-w-4xl"} mb-8`}
              variants={shouldAnimate ? textReveal : undefined}
            >
              {subtitle}
            </motion.p>
          )}

          {/* Children (CTA, buttons, etc.) */}
          {children && (
            <motion.div
              className={isCentered ? "flex justify-center" : ""}
              variants={shouldAnimate ? textReveal : undefined}
            >
              {children}
            </motion.div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
