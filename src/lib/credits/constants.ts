/**
 * Credit System Constants
 * Tier limits, features, and configuration
 */

import type { SubscriptionTier, FeatureType } from "./types";

// ============================================================================
// TIER CREDITS
// ============================================================================

export const TIER_CREDITS: Record<SubscriptionTier, number> = {
  free: 0,
  starter: 100,
  pro: 250,
  elite: 1500,
} as const;

// ============================================================================
// TIER FEATURES
// ============================================================================

export const TIER_FEATURES: Record<SubscriptionTier, FeatureType[]> = {
  free: ["support_chat"],
  starter: [
    "content_studio",
    "prompt_library",
    "support_chat",
    "idea_audit",
    // New AI Modules
    "virtual_studio",
    "cinematic_creator",
    "growth_engine",
    "audio_lab",
  ],
  pro: [
    "content_studio",
    "prompt_library",
    "support_chat",
    "business_brain",
    "document_review",
    "idea_audit",
    // New AI Modules
    "virtual_studio",
    "cinematic_creator",
    "growth_engine",
    "audio_lab",
  ],
  elite: [
    "content_studio",
    "prompt_library",
    "support_chat",
    "business_brain",
    "document_review",
    "idea_audit",
    // New AI Modules
    "virtual_studio",
    "cinematic_creator",
    "growth_engine",
    "audio_lab",
  ],
} as const;

// ============================================================================
// FEATURE METADATA
// ============================================================================

export const FEATURE_INFO: Record<
  FeatureType,
  {
    name: string;
    description: string;
    creditsPerUse: number;
    minTier: SubscriptionTier;
  }
> = {
  content_studio: {
    name: "AI Content Studio",
    description: "Generate marketing copy, social posts, emails, and more",
    creditsPerUse: 1,
    minTier: "starter",
  },
  business_brain: {
    name: "Business Brain AI",
    description: "Your personalized AI business advisor",
    creditsPerUse: 1,
    minTier: "pro",
  },
  prompt_library: {
    name: "Prompt Library",
    description: "Access curated prompts and create your own",
    creditsPerUse: 1,
    minTier: "starter",
  },
  document_review: {
    name: "Contract & Pitch Review",
    description: "AI analysis of contracts, pitch decks, and sales pages",
    creditsPerUse: 1,
    minTier: "pro",
  },
  support_chat: {
    name: "AI Support Chat",
    description: "24/7 AI-powered customer support",
    creditsPerUse: 0, // Free for all tiers
    minTier: "free",
  },
  idea_audit: {
    name: "Startup Idea Auditor",
    description: "AI-powered startup idea validation with realtime market data",
    creditsPerUse: 2,
    minTier: "starter",
  },
  // New AI Modules
  virtual_studio: {
    name: "Virtual Studio",
    description:
      "AI image generation for product photography, ad creatives, and brand assets",
    creditsPerUse: 2,
    minTier: "starter",
  },
  cinematic_creator: {
    name: "Cinematic Creator",
    description:
      "AI video generation for commercials, social reels, and explainers",
    creditsPerUse: 5,
    minTier: "starter",
  },
  growth_engine: {
    name: "Growth Engine",
    description:
      "Real-time SEO audit with SERP analysis and optimization recommendations",
    creditsPerUse: 5,
    minTier: "starter",
  },
  audio_lab: {
    name: "Audio Lab",
    description:
      "AI music and audio generation for ads, podcasts, and brand content",
    creditsPerUse: 4,
    minTier: "starter",
  },
} as const;

// ============================================================================
// TIER DISPLAY INFO
// ============================================================================

export const TIER_INFO: Record<
  SubscriptionTier,
  {
    name: string;
    description: string;
    color: string;
    bgColor: string;
  }
> = {
  free: {
    name: "Free",
    description: "Basic access",
    color: "#6b7280",
    bgColor: "#f3f4f6",
  },
  starter: {
    name: "Starter",
    description: "Perfect for getting started",
    color: "#3b82f6",
    bgColor: "#eff6ff",
  },
  pro: {
    name: "Pro",
    description: "Full AI suite for professionals",
    color: "#8b5cf6",
    bgColor: "#f5f3ff",
  },
  elite: {
    name: "Elite",
    description: "Maximum power for serious users",
    color: "#f59e0b",
    bgColor: "#fffbeb",
  },
} as const;

// ============================================================================
// PRICING CONFIGURATION
// ============================================================================

export const PRICING_CONFIG = {
  currency: "USD",
  annualDiscountPercent: 20,
  storeDiscountPercent: 10,
} as const;

// ============================================================================
// CREDIT PACK DEFAULTS
// ============================================================================

export const CREDIT_PACK_DEFAULTS = {
  boost: { credits: 50, price: 10.0 },
  power: { credits: 150, price: 25.0 },
  mega: { credits: 500, price: 75.0 },
} as const;

// ============================================================================
// LOW CREDIT THRESHOLDS
// ============================================================================

export const CREDIT_THRESHOLDS = {
  showWarning: 10, // Show warning when credits <= this
  showTopupPrompt: 5, // Show top-up prompt when credits <= this
  criticalLow: 0, // Show upgrade prompt when credits = 0
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if a tier can access a specific feature
 */
export function canTierAccessFeature(
  tier: SubscriptionTier,
  feature: FeatureType
): boolean {
  return TIER_FEATURES[tier].includes(feature);
}

/**
 * Get the minimum tier required for a feature
 */
export function getMinTierForFeature(feature: FeatureType): SubscriptionTier {
  return FEATURE_INFO[feature].minTier;
}

/**
 * Get the number of credits for a tier
 */
export function getCreditsForTier(tier: SubscriptionTier): number {
  return TIER_CREDITS[tier];
}

/**
 * Check if a tier has priority support
 */
export function hasPrioritySupport(tier: SubscriptionTier): boolean {
  return tier === "pro" || tier === "elite";
}

/**
 * Check if a tier has exclusive product access
 */
export function hasExclusiveAccess(tier: SubscriptionTier): boolean {
  return tier !== "free";
}

/**
 * Get the store discount percent for a tier
 */
export function getStoreDiscount(tier: SubscriptionTier): number {
  return tier === "free" ? 0 : PRICING_CONFIG.storeDiscountPercent;
}

/**
 * Compare two tiers (returns -1, 0, or 1)
 */
export function compareTiers(a: SubscriptionTier, b: SubscriptionTier): number {
  const order: SubscriptionTier[] = ["free", "starter", "pro", "elite"];
  return order.indexOf(a) - order.indexOf(b);
}

/**
 * Check if tier A is higher than tier B
 */
export function isTierHigher(
  a: SubscriptionTier,
  b: SubscriptionTier
): boolean {
  return compareTiers(a, b) > 0;
}
