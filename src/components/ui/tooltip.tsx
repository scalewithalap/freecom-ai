"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";

// ============================================
// PREMIUM TOOLTIP COMPONENT
// Glassmorphism design with physics-based animations
// ============================================

interface PremiumTooltipProps {
  children: React.ReactNode;
  title?: string;
  description: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  sideOffset?: number;
  delayDuration?: number;
  variant?: "default" | "info" | "warning" | "success";
  size?: "sm" | "md" | "lg";
  className?: string;
  asChild?: boolean;
}

const variantStyles = {
  default: "bg-white/95 border-white/80",
  info: "bg-blue-50/95 border-blue-200/80",
  warning: "bg-amber-50/95 border-amber-200/80",
  success: "bg-green-50/95 border-green-200/80",
};

const sizeStyles = {
  sm: "px-3 py-1 max-w-[200px]",
  md: "px-4 py-2 max-w-[280px]",
  lg: "px-5 py-3 max-w-[360px]",
};

const titleSizeStyles = {
  sm: "text-sm",
  md: "text-md",
  lg: "text-lg",
};

const descriptionSizeStyles = {
  sm: "text-xs",
  md: "text-sm",
  lg: "text-md",
};

// Detect touch device
const isTouchDevice = () => {
  if (typeof window === "undefined") return false;
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
};

// Check for reduced motion preference
const prefersReducedMotion = () => {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/**
 * PremiumTooltip - A high-fidelity tooltip component with glassmorphism styling
 *
 * Features:
 * - Translucent backdrop with blur effect
 * - Physics-based spring animations
 * - Full ARIA accessibility via Radix UI
 * - Touch-friendly behavior
 * - Respects prefers-reduced-motion
 */
export function PremiumTooltip({
  children,
  title,
  description,
  side = "top",
  align = "center",
  sideOffset = 8,
  delayDuration,
  variant = "default",
  size = "md",
  className,
  asChild = true,
}: PremiumTooltipProps) {
  const [open, setOpen] = React.useState(false);
  const [isTouch, setIsTouch] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    setIsTouch(isTouchDevice());
    setReducedMotion(prefersReducedMotion());
  }, []);

  // Increase delay for touch devices
  const effectiveDelay = delayDuration ?? (isTouch ? 500 : 300);

  // Get animation properties based on side
  const getInitialOffset = () => {
    switch (side) {
      case "bottom":
        return { y: -4 };
      case "top":
        return { y: 4 };
      case "left":
        return { x: 4 };
      case "right":
        return { x: -4 };
      default:
        return { y: 4 };
    }
  };

  return (
    <TooltipPrimitive.Provider delayDuration={effectiveDelay}>
      <TooltipPrimitive.Root open={open} onOpenChange={setOpen}>
        <TooltipPrimitive.Trigger asChild={asChild}>
          {children}
        </TooltipPrimitive.Trigger>
        <AnimatePresence>
          {open && (
            <TooltipPrimitive.Portal forceMount>
              <TooltipPrimitive.Content
                side={side}
                align={align}
                sideOffset={sideOffset}
                onPointerDownOutside={() => isTouch && setOpen(false)}
                className={cn(
                  // Base styles
                  "z-100 rounded-xl border",
                  // Glassmorphism effect
                  "backdrop-blur-lg [-webkit-backdrop-filter:blur(16px)]",
                  "shadow-[0_4px_24px_rgba(31,38,135,0.08)]",
                  // Variant styles
                  variantStyles[variant],
                  // Size styles
                  sizeStyles[size],
                  className
                )}
              >
                <motion.div
                  initial={
                    reducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, scale: 0.95, ...getInitialOffset() }
                  }
                  animate={
                    reducedMotion
                      ? { opacity: 1 }
                      : {
                          opacity: 1,
                          scale: 1,
                          x: 0,
                          y: 0,
                          transition: {
                            type: "spring",
                            stiffness: 500,
                            damping: 30,
                            mass: 0.8,
                          },
                        }
                  }
                  exit={
                    reducedMotion
                      ? { opacity: 0 }
                      : {
                          opacity: 0,
                          scale: 0.95,
                          transition: {
                            duration: 0.15,
                            ease: "easeOut",
                          },
                        }
                  }
                  role="tooltip"
                >
                  {title && (
                    <p
                      className={cn(
                        "font-heading font-bold text-us-headline mb-0.5",
                        titleSizeStyles[size]
                      )}
                    >
                      {title}
                    </p>
                  )}
                  <p
                    className={cn(
                      "text-us-headline/70 font-semibold leading-relaxed",
                      descriptionSizeStyles[size]
                    )}
                  >
                    {description}
                  </p>
                </motion.div>
              </TooltipPrimitive.Content>
            </TooltipPrimitive.Portal>
          )}
        </AnimatePresence>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}

// ============================================
// ORIGINAL TOOLTIP COMPONENTS (for backward compatibility)
// ============================================

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  );
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return (
    <TooltipProvider>
      <TooltipPrimitive.Root data-slot="tooltip" {...props} />
    </TooltipProvider>
  );
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

function TooltipContent({
  className,
  sideOffset = 4,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn(
          // Updated to premium glassmorphism style
          "z-100 w-fit rounded-xl px-4 py-3 max-w-[280px]",
          "bg-white/95 border border-white/80",
          "backdrop-blur-lg [-webkit-backdrop-filter:blur(16px)]",
          "shadow-[0_4px_24px_rgba(31,38,135,0.08)]",
          "text-xs text-[#6b6b6b] leading-relaxed",
          // Animations
          "animate-in fade-in-0 zoom-in-95",
          "data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95",
          "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2",
          "data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
          "origin-(--radix-tooltip-content-transform-origin)",
          className
        )}
        {...props}
      >
        {children}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
