"use client";

import { ReactNode } from "react";
import { motion, Variants, useReducedMotion } from "motion/react";

// ============================================
// ANIMATION VARIANTS
// Consistent Framer Motion configurations
// ============================================

// Standard fade in from bottom
export const fadeInUp: Variants = {
  hidden: {
    opacity: 0,
    y: 30,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
};

// Fade in with scale
export const fadeInScale: Variants = {
  hidden: {
    opacity: 0,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 0.4,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
};

// Stagger container for children
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
};

// Stagger container with faster timing
export const staggerContainerFast: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.05,
    },
  },
};

// Card reveal animation
export const cardReveal: Variants = {
  hidden: {
    opacity: 0,
    y: 40,
    scale: 0.95,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
};

// Slide in from left
export const slideInLeft: Variants = {
  hidden: {
    opacity: 0,
    x: -40,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
};

// Slide in from right
export const slideInRight: Variants = {
  hidden: {
    opacity: 0,
    x: 40,
  },
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      duration: 0.5,
      ease: [0.25, 0.46, 0.45, 0.94],
    },
  },
};

// Pulse animation for orbs
export const pulseAnimation: Variants = {
  initial: {
    scale: 1,
    opacity: 0.6,
  },
  animate: {
    scale: [1, 1.05, 1],
    opacity: [0.6, 0.8, 0.6],
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: "easeInOut",
    },
  },
};

// Spring configuration for physics-based animations
export const springConfig = {
  type: "spring" as const,
  stiffness: 100,
  damping: 15,
};

// ============================================
// REUSABLE ANIMATION COMPONENTS
// ============================================

interface FadeInUpProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "article" | "aside" | "header" | "footer";
}

/** Fade in from bottom animation wrapper */
export function FadeInUp({
  children,
  delay = 0,
  className = "",
  as = "div",
}: FadeInUpProps) {
  const prefersReducedMotion = useReducedMotion();
  const Component = motion[as];

  return (
    <Component
      initial={prefersReducedMotion ? undefined : "hidden"}
      animate={prefersReducedMotion ? undefined : "visible"}
      variants={{
        hidden: { opacity: 0, y: 30 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, delay, ease: [0.25, 0.46, 0.45, 0.94] },
        },
      }}
      className={className}
    >
      {children}
    </Component>
  );
}

interface ScrollRevealProps {
  children: ReactNode;
  delay?: number;
  className?: string;
  threshold?: number;
  once?: boolean;
}

/** Scroll-triggered reveal animation */
export function ScrollReveal({
  children,
  delay = 0,
  className = "",
  threshold = 0.2,
  once = true,
}: ScrollRevealProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 40 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once, amount: threshold }}
      transition={{ duration: 0.6, delay, ease: [0.25, 0.46, 0.45, 0.94] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerChildrenProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
}

/** Container that staggers children animations */
export function StaggerChildren({
  children,
  className = "",
  staggerDelay = 0.1,
}: StaggerChildrenProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? undefined : "hidden"}
      whileInView={prefersReducedMotion ? undefined : "visible"}
      viewport={{ once: true, amount: 0.1 }}
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: { staggerChildren: staggerDelay, delayChildren: 0.1 },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps {
  children: ReactNode;
  className?: string;
}

/** Individual stagger item - must be child of StaggerChildren */
export function StaggerItem({ children, className = "" }: StaggerItemProps) {
  return (
    <motion.div variants={cardReveal} className={className}>
      {children}
    </motion.div>
  );
}

// ============================================
// GRADIENT ORB COMPONENTS
// ============================================

type OrbColor =
  | "pink"
  | "lavender"
  | "mint"
  | "sky"
  | "peach"
  | "coral"
  | "rose"
  | "amber"
  | "teal";
type OrbSize = "sm" | "md" | "lg" | "xl";
type OrbPosition =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "center-left"
  | "center-right";

const orbColorMap: Record<OrbColor, string> = {
  pink: "gradient-orb-pink",
  lavender: "gradient-orb-lavender",
  mint: "gradient-orb-mint",
  sky: "gradient-orb-sky",
  peach: "gradient-orb-peach",
  coral: "gradient-orb-coral",
  rose: "gradient-orb-rose",
  amber: "gradient-orb-amber",
  teal: "gradient-orb-teal",
};

const orbSizeMap: Record<OrbSize, string> = {
  sm: "orb-sm",
  md: "orb-md",
  lg: "orb-lg",
  xl: "orb-xl",
};

const orbPositionMap: Record<OrbPosition, string> = {
  "top-left": "orb-top-left",
  "top-right": "orb-top-right",
  "bottom-left": "orb-bottom-left",
  "bottom-right": "orb-bottom-right",
  "center-left": "orb-center-left",
  "center-right": "orb-center-right",
};

interface GradientOrbProps {
  color: OrbColor;
  size: OrbSize;
  position: OrbPosition;
  animate?: boolean;
  animationSpeed?: "slow" | "normal" | "fast";
}

/** Single gradient orb */
export function GradientOrb({
  color,
  size,
  position,
  animate = true,
  animationSpeed = "normal",
}: GradientOrbProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = animate && !prefersReducedMotion;

  const animationClass = shouldAnimate
    ? animationSpeed === "slow"
      ? "animate-orb-drift-slow"
      : animationSpeed === "fast"
        ? "animate-orb-drift-fast"
        : "animate-orb-drift"
    : "";

  return (
    <div
      className={`gradient-orb ${orbColorMap[color]} ${orbSizeMap[size]} ${orbPositionMap[position]} ${animationClass} animate-glow-pulse`}
      aria-hidden="true"
    />
  );
}

interface OrbsContainerProps {
  children: ReactNode;
}

/** Container for gradient orbs */
export function OrbsContainer({ children }: OrbsContainerProps) {
  return (
    <div className="orbs-container" aria-hidden="true">
      {children}
    </div>
  );
}

// ============================================
// PRESET ORB LAYOUTS
// ============================================

/** Standard hero orbs layout - 4 orbs */
export function HeroOrbs() {
  return (
    <OrbsContainer>
      <GradientOrb
        color="pink"
        size="lg"
        position="top-left"
        animationSpeed="slow"
      />
      <GradientOrb
        color="lavender"
        size="xl"
        position="top-right"
        animationSpeed="normal"
      />
      <GradientOrb
        color="sky"
        size="md"
        position="bottom-left"
        animationSpeed="fast"
      />
      <GradientOrb
        color="peach"
        size="lg"
        position="bottom-right"
        animationSpeed="slow"
      />
    </OrbsContainer>
  );
}

/** Minimal orbs layout - 2 orbs */
export function MinimalOrbs() {
  return (
    <OrbsContainer>
      <GradientOrb
        color="pink"
        size="md"
        position="top-right"
        animationSpeed="slow"
      />
      <GradientOrb
        color="lavender"
        size="md"
        position="bottom-left"
        animationSpeed="slow"
      />
    </OrbsContainer>
  );
}

/** Side orbs layout - orbs on sides only */
export function SideOrbs() {
  return (
    <OrbsContainer>
      <GradientOrb
        color="sky"
        size="lg"
        position="center-left"
        animationSpeed="slow"
      />
      <GradientOrb
        color="mint"
        size="lg"
        position="center-right"
        animationSpeed="slow"
      />
    </OrbsContainer>
  );
}

// ============================================
// GLASS SECTION WRAPPERS
// ============================================

interface GlassSectionProps {
  children: ReactNode;
  className?: string;
  orbs?: "hero" | "minimal" | "side" | "none";
  variant?: "default" | "alt" | "cta";
}

/** Pre-styled glass section with optional orbs */
export function GlassSection({
  children,
  className = "",
  orbs = "none",
  variant = "default",
}: GlassSectionProps) {
  const sectionClass =
    variant === "alt"
      ? "glass-page-section-alt"
      : variant === "cta"
        ? "glass-cta-section"
        : "glass-page-section";

  return (
    <section className={`${sectionClass} ${className}`}>
      {orbs === "hero" && <HeroOrbs />}
      {orbs === "minimal" && <MinimalOrbs />}
      {orbs === "side" && <SideOrbs />}
      <div className="relative z-10">{children}</div>
    </section>
  );
}

interface GlassHeroProps {
  children: ReactNode;
  className?: string;
}

/** Pre-styled glass hero section with orbs */
export function GlassHero({ children, className = "" }: GlassHeroProps) {
  return (
    <section className={`glass-hero-section ${className}`}>
      <HeroOrbs />
      <div className="relative z-10">{children}</div>
    </section>
  );
}
