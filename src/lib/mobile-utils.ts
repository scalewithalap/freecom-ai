/**
 * Mobile Utilities
 *
 * Utilities for mobile-specific features:
 * - Haptic feedback (vibration)
 * - Input mode detection
 * - Touch device detection
 * - Safe area handling
 */

/**
 * Trigger haptic feedback on supported devices
 * Uses the Vibration API for subtle touch feedback
 */
export function triggerHaptic(
  pattern: "light" | "medium" | "heavy" | "success" | "error" = "light"
): void {
  if (typeof navigator === "undefined" || !navigator.vibrate) return;

  const patterns: Record<string, number | number[]> = {
    light: 10,
    medium: 25,
    heavy: 50,
    success: [10, 50, 10],
    error: [50, 30, 50],
  };

  try {
    navigator.vibrate(patterns[pattern]);
  } catch {
    // Vibration not supported - silently fail
  }
}

/**
 * Get the appropriate inputMode for different input types
 * https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inputmode
 */
export function getInputMode(
  type: "email" | "phone" | "url" | "search" | "number" | "decimal" | "text"
): "email" | "tel" | "url" | "search" | "numeric" | "decimal" | "text" {
  const modes: Record<
    string,
    "email" | "tel" | "url" | "search" | "numeric" | "decimal" | "text"
  > = {
    email: "email",
    phone: "tel",
    url: "url",
    search: "search",
    number: "numeric",
    decimal: "decimal",
    text: "text",
  };
  return modes[type] || "text";
}

/**
 * Check if the current device is a touch device
 */
export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "ontouchstart" in window ||
    navigator.maxTouchPoints > 0 ||
    // @ts-expect-error - msMaxTouchPoints is IE-specific
    navigator.msMaxTouchPoints > 0
  );
}

/**
 * Check if the device is mobile based on viewport width
 */
export function isMobile(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth < 768;
}

/**
 * Check if the device is a tablet based on viewport width
 */
export function isTablet(): boolean {
  if (typeof window === "undefined") return false;
  return window.innerWidth >= 768 && window.innerWidth < 1024;
}

/**
 * Get safe area insets (for iPhone notch, etc.)
 */
export function getSafeAreaInsets(): {
  top: number;
  bottom: number;
  left: number;
  right: number;
} {
  if (
    typeof window === "undefined" ||
    typeof getComputedStyle === "undefined"
  ) {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }

  const style = getComputedStyle(document.documentElement);

  return {
    top: parseInt(style.getPropertyValue("--sat") || "0", 10),
    bottom: parseInt(style.getPropertyValue("--sab") || "0", 10),
    left: parseInt(style.getPropertyValue("--sal") || "0", 10),
    right: parseInt(style.getPropertyValue("--sar") || "0", 10),
  };
}

/**
 * Prevent iOS rubber-band scrolling on a specific element
 */
export function preventOverscroll(element: HTMLElement): () => void {
  const touchMoveHandler = (e: TouchEvent) => {
    const target = e.target as HTMLElement;
    if (element.contains(target)) {
      if (element.scrollHeight <= element.clientHeight) {
        e.preventDefault();
      }
    }
  };

  element.addEventListener("touchmove", touchMoveHandler, { passive: false });

  return () => {
    element.removeEventListener("touchmove", touchMoveHandler);
  };
}

/**
 * Lock body scroll (for modals, overlays)
 */
export function lockBodyScroll(): () => void {
  if (typeof document === "undefined") return () => {};

  const scrollY = window.scrollY;
  const body = document.body;

  body.style.position = "fixed";
  body.style.top = `-${scrollY}px`;
  body.style.width = "100%";
  body.style.overflow = "hidden";

  return () => {
    body.style.position = "";
    body.style.top = "";
    body.style.width = "";
    body.style.overflow = "";
    window.scrollTo(0, scrollY);
  };
}
