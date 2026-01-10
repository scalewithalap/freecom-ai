"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowRight, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTopBar } from "@/contexts/TopBarContext";

// ============================================
// TYPES
// ============================================

interface HeroBadge {
  /** Optional icon to display before badge text */
  icon?: LucideIcon;
  /** Badge text content */
  text: string;
}

interface HeroCTA {
  /** Button text */
  text: string;
  /** Navigation href */
  href: string;
  /** Optional icon to display after text */
  icon?: LucideIcon;
}

interface HeroImage {
  /** Image source URL */
  src: string;
  /** Alt text for accessibility */
  alt: string;
  /** Image positioning: 'right' for split-pane, 'float' for floating above content */
  position?: "right" | "float";
}

interface FloatingElement {
  /** Content to render (icon, shape, image) */
  content: ReactNode;
  /** CSS positioning classes (e.g., "top-10 left-10") */
  position: string;
  /** Animation delay in seconds */
  delay?: number;
  /** Custom animation duration */
  duration?: number;
}

export interface InternalHeroSectionProps {
  /** Optional badge displayed above the title */
  badge?: HeroBadge;
  /** Main headline text (supports rich content) */
  title: ReactNode;
  /** Optional gradient-styled portion of title */
  gradientTitle?: string;
  /** Subheadline/description text */
  description: string;
  /** Primary CTA button (filled style) */
  primaryCta?: HeroCTA;
  /** Secondary CTA button (outline style) */
  secondaryCta?: HeroCTA;
  /** Optional hero image/illustration */
  image?: HeroImage;
  /** Decorative floating elements */
  floatingElements?: FloatingElement[];
  /** Layout variant */
  layout?: "centered" | "split";
  /** Additional CSS classes */
  className?: string;
}

// ============================================
// ANIMATION VARIANTS (Physics-based)
// ============================================

const springConfig = {
  type: "spring" as const,
  stiffness: 120,
  damping: 20,
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const fadeInUp: Variants = {
  hidden: {
    opacity: 0,
    y: 35,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: springConfig,
  },
};

const scaleIn: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.92,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      ...springConfig,
      delay: 0.3,
    },
  },
};

const slideInRight: Variants = {
  hidden: {
    opacity: 0,
    x: 60,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      ...springConfig,
      delay: 0.2,
    },
  },
};

// Floating element animation (bobbing)
const floatAnimation: Variants = {
  initial: { y: 0 },
  animate: (custom: { delay: number; duration: number }) => ({
    y: [-10, 10, -10],
    transition: {
      delay: custom.delay,
      duration: custom.duration,
      repeat: Infinity,
      ease: "easeInOut",
    },
  }),
};

// ============================================
// COMPONENT
// ============================================

export function InternalHeroSection({
  badge,
  title,
  gradientTitle,
  description,
  primaryCta,
  secondaryCta,
  image,
  floatingElements,
  layout = "centered",
  className = "",
}: InternalHeroSectionProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const { isTopBarVisible } = useTopBar();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const shouldAnimate = isMounted && !prefersReducedMotion;
  const isSplitLayout = layout === "split" && image;

  return (
    <section
      className={`internal-hero-section relative min-h-[60vh] overflow-hidden bg-white/70 backdrop-blur-3xl ${className}`}
      aria-label="Page hero"
    >
      {/* Enhanced Gradient Background */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Primary Soft Glow */}
        <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] bg-blue-100/50 rounded-full blur-[100px] animate-pulse-soft" />
        {/* Secondary Warm Glow */}
        <div
          className="absolute bottom-[-10%] right-[10%] w-[500px] h-[500px] bg-purple-100/40 rounded-full blur-[80px] animate-pulse-soft"
          style={{ animationDelay: "2s" }}
        />
        {/* Accent Glow */}
        <div
          className="absolute top-[40%] left-[-10%] w-[400px] h-[400px] bg-pink-50/60 rounded-full blur-[90px] animate-pulse-soft"
          style={{ animationDelay: "1s" }}
        />
      </div>

      {/* Floating Elements (Decorative) */}
      {floatingElements && (
        <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
          {floatingElements.map((el, index) => (
            <motion.div
              key={index}
              className={`absolute ${el.position}`}
              variants={floatAnimation}
              initial="initial"
              animate={shouldAnimate ? "animate" : undefined}
              custom={{ delay: el.delay || 0, duration: el.duration || 6 }}
            >
              {el.content}
            </motion.div>
          ))}
        </div>
      )}

      {/* Top padding to account for fixed header */}
      <div
        className={`relative z-10 w-[95%] max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 transition-all duration-300 ${
          isTopBarVisible ? "pt-50 pb-20" : "pt-35 pb-20"
        } ${isSplitLayout ? "md:pt-36 md:pb-24" : ""}`}
      >
        <div
          className={`${
            isSplitLayout
              ? "flex flex-col lg:flex-row lg:items-center lg:justify-between gap-12 lg:gap-16"
              : ""
          }`}
        >
          {/* Content Container */}
          <motion.div
            className={`${isSplitLayout ? "lg:flex-1 lg:max-w-[55%]" : "text-center max-w-5xl mx-auto"}`}
            initial={shouldAnimate ? "hidden" : undefined}
            animate={shouldAnimate ? "visible" : undefined}
            variants={staggerContainer}
          >
            {/* Badge */}
            {badge && (
              <motion.div variants={fadeInUp} className="mb-8">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 bg-zh-primary-hover/1 border border-zh-primary-hover/10 text-zh-primary-hover rounded-full text-md font-semibold shadow-sm backdrop-blur-sm">
                  {badge.icon && <badge.icon className="w-3.5 h-3.5" />}
                  {badge.text}
                </span>
              </motion.div>
            )}

            {/* Headline */}
            <motion.h1
              variants={fadeInUp}
              className="font-heading font-bold text-zh-headline leading-[1.1] mb-8 tracking-tight max-w-4xl mx-auto"
            >
              <span className="block text-4xl sm:text-5xl md:text-6xl lg:text-7xl">
                {title}
                {gradientTitle && (
                  <>
                    {" "}
                    <span className="gradient-text">{gradientTitle}</span>
                  </>
                )}
              </span>
            </motion.h1>

            {/* Description */}
            <motion.p
              variants={fadeInUp}
              className="text-lg sm:text-xl md:text-2xl text-gray-600 mb-10 leading-relaxed font-medium max-w-6xl mx-auto"
            >
              {description}
            </motion.p>

            {/* CTA Buttons */}
            {(primaryCta || secondaryCta) && (
              <motion.div
                variants={fadeInUp}
                className={`flex flex-col sm:flex-row gap-4 ${
                  isSplitLayout ? "" : "items-center justify-center"
                }`}
              >
                {primaryCta && (
                  <Link href={primaryCta.href}>
                    <Button
                      size="lg"
                      className="bg-zh-primary hover:bg-zh-primary-hover border-2 border-zh-primary hover:border-zh-primary-hover text-white font-bold text-lg px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1"
                    >
                      {primaryCta.text}
                      {primaryCta.icon ? (
                        <primaryCta.icon className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                      ) : (
                        <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                      )}
                    </Button>
                  </Link>
                )}
                {secondaryCta && (
                  <Link href={secondaryCta.href}>
                    <Button
                      size="lg"
                      variant="ghost"
                      className="text-gray-700 hover:text-zh-headline border-2 border-gray-400 hover:border-zh-headline font-semibold text-lg px-8 py-4 h-auto rounded-xl hover:bg-gray-50 transition-all duration-300 hover:-translate-y-1"
                    >
                      {secondaryCta.text}
                      {secondaryCta.icon && (
                        <secondaryCta.icon className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                      )}
                    </Button>
                  </Link>
                )}
              </motion.div>
            )}
          </motion.div>

          {/* Image Container (for split layout) */}
          {image && isSplitLayout && (
            <motion.div
              className="lg:flex-1 lg:max-w-[45%]"
              initial={shouldAnimate ? "hidden" : undefined}
              animate={shouldAnimate ? "visible" : undefined}
              variants={slideInRight}
            >
              <div className="relative hero-float-image">
                <Image
                  src={image.src}
                  alt={image.alt}
                  width={600}
                  height={500}
                  className="w-full h-auto rounded-3xl shadow-2xl ring-1 ring-gray-900/5 backdrop-blur-sm bg-white/50"
                  priority
                />
              </div>
            </motion.div>
          )}
        </div>

        {/* Floating Image (centered layout) */}
        {image && !isSplitLayout && image.position === "float" && (
          <motion.div
            className="mt-16 max-w-4xl mx-auto"
            initial={shouldAnimate ? "hidden" : undefined}
            animate={shouldAnimate ? "visible" : undefined}
            variants={scaleIn}
          >
            <div className="relative hero-float-image group">
              <div className="absolute -inset-1 bg-linear-to-r from-zh-primary to-zh-primary-hover rounded-3xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
              <Image
                src={image.src}
                alt={image.alt}
                width={1000}
                height={600}
                className="relative w-full h-auto rounded-3xl shadow-2xl ring-1 ring-gray-900/5 bg-white"
                priority
              />
            </div>
          </motion.div>
        )}
      </div>

      {/* Bottom Fade Gradient */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-linear-to-t from-white to-transparent pointer-events-none" />
    </section>
  );
}

export default InternalHeroSection;
