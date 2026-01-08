"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Loader2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

// ============================================
// LOADING STATE COMPONENT
// ============================================

interface LoadingStateProps {
  /** Loading message */
  message?: string;
  /** Style variant */
  variant?: "glass" | "minimal" | "inline";
  /** Custom class name */
  className?: string;
}

export function LoadingState({
  message = "Loading...",
  variant = "glass",
  className = "",
}: LoadingStateProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  if (variant === "inline") {
    return (
      <div className={`flex items-center justify-center py-8 ${className}`}>
        <Loader2 className="w-6 h-6 text-zh-primary animate-spin" />
        {message && <span className="ml-3 text-(--zh-body)/60">{message}</span>}
      </div>
    );
  }

  if (variant === "minimal") {
    return (
      <div className={`flex items-center justify-center py-32 ${className}`}>
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin mx-auto mb-4" />
          <p className="text-gray-600">{message}</p>
        </div>
      </div>
    );
  }

  // Glass variant (default)
  return (
    <motion.div
      className={`flex items-center justify-center py-32 ${className}`}
      initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
      animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
      transition={{ duration: 0.3 }}
    >
      <div className="glass-content-card p-12 text-center">
        <Loader2 className="w-12 h-12 text-zh-primary animate-spin mx-auto mb-4" />
        <p className="text-(--zh-body)/60">{message}</p>
      </div>
    </motion.div>
  );
}

// ============================================
// EMPTY STATE COMPONENT
// ============================================

interface EmptyStateAction {
  label: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "outline";
}

interface EmptyStateProps {
  /** Icon to display */
  icon: LucideIcon;
  /** Title text */
  title: string;
  /** Description text */
  description: string;
  /** Optional action button(s) */
  actions?: EmptyStateAction[];
  /** Style variant */
  variant?: "glass" | "minimal";
  /** Custom class name */
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actions = [],
  variant = "glass",
  className = "",
}: EmptyStateProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const content = (
    <>
      <div className="w-20 h-20 rounded-full bg-linear-to-br from-zh-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
        <Icon className="w-10 h-10 text-(--zh-body)/30" />
      </div>
      <h3 className="font-heading font-bold text-2xl text-zh-headline mb-3">
        {title}
      </h3>
      <p className="text-gray-600 mb-6 max-w-md mx-auto">{description}</p>
      {actions.length > 0 && (
        <div className="flex items-center justify-center gap-3 flex-wrap">
          {actions.map((action, index) => {
            const ButtonComponent = (
              <Button
                key={index}
                onClick={action.onClick}
                variant={action.variant === "outline" ? "outline" : "default"}
                className={
                  action.variant === "outline"
                    ? "border-zh-primary text-zh-primary hover:bg-zh-primary hover:text-white"
                    : "bg-zh-primary hover:bg-purple-600 text-white font-semibold"
                }
              >
                {action.label}
              </Button>
            );

            if (action.href) {
              return (
                <Link key={index} href={action.href}>
                  {ButtonComponent}
                </Link>
              );
            }
            return ButtonComponent;
          })}
        </div>
      )}
    </>
  );

  if (variant === "minimal") {
    return <div className={`text-center py-20 ${className}`}>{content}</div>;
  }

  // Glass variant (default)
  return (
    <motion.div
      className={`text-center py-20 ${className}`}
      initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
      animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
      transition={{ duration: 0.4 }}
    >
      <div className="glass-content-card p-12 max-w-md mx-auto">{content}</div>
    </motion.div>
  );
}

// ============================================
// ERROR STATE COMPONENT
// ============================================

interface ErrorStateProps {
  /** Title text */
  title?: string;
  /** Error message / description */
  message?: string;
  /** Retry action */
  onRetry?: () => void;
  /** Go home action */
  showHomeLink?: boolean;
  /** Custom class name */
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  showHomeLink = true,
  className = "",
}: ErrorStateProps) {
  return (
    <div className={`text-center py-20 ${className}`}>
      <div className="glass-content-card p-12 max-w-md mx-auto">
        <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6">
          <span className="text-4xl">⚠️</span>
        </div>
        <h3 className="font-heading font-bold text-2xl text-zh-headline mb-3">
          {title}
        </h3>
        <p className="text-gray-600 mb-6">{message}</p>
        <div className="flex items-center justify-center gap-3">
          {onRetry && (
            <Button
              onClick={onRetry}
              className="bg-zh-primary hover:bg-purple-600 text-white font-semibold"
            >
              Try Again
            </Button>
          )}
          {showHomeLink && (
            <Link href="/">
              <Button
                variant="outline"
                className="border-gray-300 hover:bg-gray-100"
              >
                Go Home
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
