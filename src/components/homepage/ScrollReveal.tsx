"use client";

import { ReactNode, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  fadeInUp,
  scaleIn,
  slideInLeft,
  slideInRight,
  viewportConfig,
  viewportConfigEarly,
} from "./AnimationVariants";

type AnimationType = "fadeInUp" | "scaleIn" | "slideInLeft" | "slideInRight";

interface ScrollRevealProps {
  children: ReactNode;
  animation?: AnimationType;
  className?: string;
  delay?: number;
  threshold?: "default" | "early";
  once?: boolean;
}

const animationVariants = {
  fadeInUp,
  scaleIn,
  slideInLeft,
  slideInRight,
};

/**
 * ScrollReveal - Wraps children in scroll-triggered animation
 * Respects user's reduced motion preferences
 */
export function ScrollReveal({
  children,
  animation = "fadeInUp",
  className = "",
  delay = 0,
  threshold = "default",
  once = true,
}: ScrollRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Skip animation for reduced motion or SSR
  if (prefersReducedMotion || !isMounted) {
    return <div className={className}>{children}</div>;
  }

  const variants = animationVariants[animation];
  const viewport = threshold === "early" ? viewportConfigEarly : viewportConfig;

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ ...viewport, once }}
      variants={variants}
      transition={{ delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerContainerProps {
  children: ReactNode;
  className?: string;
  staggerDelay?: number;
  threshold?: "default" | "early";
}

/**
 * StaggerContainer - Container that staggers children animations
 */
export function StaggerContainer({
  children,
  className = "",
  staggerDelay = 0.1,
  threshold = "default",
}: StaggerContainerProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (prefersReducedMotion || !isMounted) {
    return <div className={className}>{children}</div>;
  }

  const viewport = threshold === "early" ? viewportConfigEarly : viewportConfig;

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={viewport}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
            delayChildren: 0.1,
          },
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

/**
 * StaggerItem - Child item for StaggerContainer
 */
export function StaggerItem({ children, className = "" }: StaggerItemProps) {
  return (
    <motion.div variants={fadeInUp} className={className}>
      {children}
    </motion.div>
  );
}
