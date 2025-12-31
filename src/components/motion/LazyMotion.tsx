"use client";

import dynamic from "next/dynamic";
import { ComponentType, ReactNode } from "react";

// Lazy load motion components to reduce initial bundle size
// Only loads animation library when animations are actually needed

// Placeholder for loading state
const LoadingDiv = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => <div className={className}>{children}</div>;

// Dynamically import motion components
export const LazyMotionDiv = dynamic(
  () =>
    import("motion/react").then(
      (mod) =>
        mod.motion.div as ComponentType<
          React.ComponentProps<"div"> & {
            initial?: unknown;
            animate?: unknown;
            exit?: unknown;
            transition?: unknown;
            whileHover?: unknown;
            whileTap?: unknown;
            variants?: unknown;
          }
        >
    ),
  {
    ssr: false,
    loading: () => <LoadingDiv />,
  }
);

export const LazyMotionSection = dynamic(
  () =>
    import("motion/react").then(
      (mod) =>
        mod.motion.section as ComponentType<
          React.ComponentProps<"section"> & {
            initial?: unknown;
            animate?: unknown;
            exit?: unknown;
            transition?: unknown;
            whileHover?: unknown;
            whileTap?: unknown;
            variants?: unknown;
          }
        >
    ),
  {
    ssr: false,
    loading: () => <LoadingDiv />,
  }
);

export const LazyMotionSpan = dynamic(
  () =>
    import("motion/react").then(
      (mod) =>
        mod.motion.span as ComponentType<
          React.ComponentProps<"span"> & {
            initial?: unknown;
            animate?: unknown;
            exit?: unknown;
            transition?: unknown;
            whileHover?: unknown;
            whileTap?: unknown;
            variants?: unknown;
          }
        >
    ),
  {
    ssr: false,
    loading: () => <LoadingDiv />,
  }
);

// Re-export the hook for reduced motion preference
export { useReducedMotion } from "motion/react";

// Utility to check if animations should be enabled
export function shouldAnimate(prefersReducedMotion: boolean | null): boolean {
  return !prefersReducedMotion;
}
