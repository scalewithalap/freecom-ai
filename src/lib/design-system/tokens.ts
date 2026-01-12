/**
 * Design System Tokens
 *
 * This file exports CSS variable values as TypeScript constants
 * for type-safe usage throughout the application.
 */

// ============================================
// COLOR TOKENS
// ============================================

export const colors = {
  // Brand Colors
  primary: "var(--zh-primary)", // #cb0000
  primaryHover: "var(--zh-primary-hover)", // #9810fa
  accent: "var(--zh-accent)", // #f5a623
  headline: "var(--zh-headline)", // #070707
  body: "var(--zh-body)", // #1a1a1a
  darkBg: "var(--zh-dark-bg)", // #0b0b0b
  lightBg: "var(--zh-light-bg)", // #ffffff

  // Semantic Colors
  background: "var(--background)",
  foreground: "var(--foreground)",
  muted: "var(--muted)",
  mutedForeground: "var(--muted-foreground)",
  border: "var(--border)",
  destructive: "var(--destructive)",

  // Pastel Gradients (Glassmorphism)
  pastelPink: "var(--pastel-pink)",
  pastelLavender: "var(--pastel-lavender)",
  pastelMint: "var(--pastel-mint)",
  pastelPeach: "var(--pastel-peach)",
  pastelSky: "var(--pastel-sky)",
  pastelCoral: "var(--pastel-coral)",
} as const;

// ============================================
// TYPOGRAPHY TOKENS
// ============================================

export const typography = {
  fontBody: "var(--font-body)", // Body Font
  fontHeading: "var(--font-heading)", // Heading Font

  // Font Sizes (matching globals.css)
  sizes: {
    h1: "2.5rem", // 40px
    h2: "2rem", // 32px
    h3: "1.5rem", // 24px
    h4: "1.25rem", // 20px
    h5: "1rem", // 16px
    h6: "0.875rem", // 14px
    body: "1rem", // 16px
    small: "0.875rem", // 14px
    xs: "0.75rem", // 12px
  },

  // Font Weights
  weights: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
} as const;

// ============================================
// SPACING TOKENS
// ============================================

export const spacing = {
  // Section Padding
  section: {
    py: "py-20 md:py-28",
    px: "px-4 sm:px-6 lg:px-8",
  },

  // Card Padding
  card: {
    sm: "p-4",
    md: "p-5",
    lg: "p-6 md:p-8",
  },

  // Content Max Widths
  maxWidth: {
    content: "max-w-[1440px]",
    narrow: "max-w-3xl",
    wide: "max-w-7xl",
  },

  // Common Gaps
  gap: {
    xs: "gap-2",
    sm: "gap-4",
    md: "gap-6",
    lg: "gap-8",
    xl: "gap-12",
  },
} as const;

// ============================================
// RADIUS TOKENS
// ============================================

export const radius = {
  sm: "var(--radius-sm)",
  md: "var(--radius-md)",
  lg: "var(--radius-lg)",
  xl: "var(--radius-xl)",
  "2xl": "var(--radius-2xl)",
  "3xl": "var(--radius-3xl)",
  full: "9999px",
} as const;

// ============================================
// GLASSMORPHISM TOKENS
// ============================================

export const glass = {
  bg: "var(--glass-bg)",
  bgStrong: "var(--glass-bg-strong)",
  border: "var(--glass-border)",
  shadow: "var(--glass-shadow)",
  shadowLg: "var(--glass-shadow-lg)",
  blur: "var(--glass-blur)",
  blurLg: "var(--glass-blur-lg)",
} as const;

// ============================================
// ANIMATION TOKENS
// ============================================

export const animation = {
  duration: {
    fast: "150ms",
    normal: "300ms",
    slow: "500ms",
  },
  easing: {
    default: "ease-out",
    smooth: "cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    spring: "cubic-bezier(0.16, 1, 0.3, 1)",
  },
} as const;

// ============================================
// CSS CLASS UTILITIES
// ============================================

/** Common glass card classes */
export const glassCardClasses = "glass-card rounded-xl";

/** Common glass content card classes */
export const glassContentCardClasses = "glass-content-card";

/** Common section classes for light gradient background */
export const sectionLightClasses = "section-light-gradient";

/** Gradient text classes */
export const gradientTextClasses = "gradient-text";

/** Primary button classes */
export const btnPrimaryClasses =
  "bg-zh-primary hover:bg-purple-600 text-white font-semibold";

/** Secondary/outline button classes */
export const btnOutlineClasses =
  "border-zh-primary text-zh-primary hover:bg-zh-primary hover:text-white";
