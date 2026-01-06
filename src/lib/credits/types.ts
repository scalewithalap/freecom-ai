/**
 * Credit System Types
 * Type definitions for the AI Studio credit metering system
 */

// ============================================================================
// TIER TYPES
// ============================================================================

export type SubscriptionTier = "free" | "starter" | "pro" | "elite";

export type BillingInterval = "month" | "year";

// ============================================================================
// CREDIT BALANCE
// ============================================================================

export interface CreditBalance {
  customerId: string;

  // Subscription credits (reset each billing cycle)
  subscriptionCredits: number;
  subscriptionCreditsUsed: number;
  subscriptionRemaining: number;

  // Top-up credits (never expire)
  topupCredits: number;

  // Total available (subscription remaining + topup)
  totalAvailable: number;

  // Current tier
  currentTier: SubscriptionTier;

  // Billing cycle dates
  cycleStart: string | null;
  cycleEnd: string | null;

  // Days remaining in cycle
  daysRemaining: number | null;
}

// ============================================================================
// CREDIT TRANSACTIONS
// ============================================================================

export type TransactionType =
  | "subscription_grant"
  | "subscription_reset"
  | "usage"
  | "topup_purchase"
  | "refund"
  | "admin_adjustment"
  | "promotion";

export type FeatureType =
  | "content_studio"
  | "business_brain"
  | "prompt_library"
  | "document_review"
  | "support_chat"
  | "idea_audit"
  // New AI Modules
  | "virtual_studio" // AI Image Generation
  | "cinematic_creator" // AI Video Generation
  | "growth_engine" // AI SEO Audit
  | "audio_lab"; // AI Music Generation

export interface CreditTransaction {
  id: string;
  customerId: string;
  transactionType: TransactionType;
  creditsDelta: number;
  creditsBefore: number;
  creditsAfter: number;
  sourceType: string | null;
  sourceId: string | null;
  feature: FeatureType | null;
  description: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

// ============================================================================
// CREDIT OPERATIONS
// ============================================================================

export interface ConsumeResult {
  success: boolean;
  creditsRemaining: number;
  errorMessage?: string;
  transactionId?: string;
}

export interface FeatureAccessResult {
  allowed: boolean;
  creditsAvailable: number;
  reason?: string;
}

// ============================================================================
// SUBSCRIPTION PLANS
// ============================================================================

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  currency: string;
  billingInterval: BillingInterval;
  tierSlug: SubscriptionTier;
  monthlyCredits: number;
  discountPercent: number;
  storeDiscountPercent: number;
  hasExclusiveAccess: boolean;
  hasPrioritySupport: boolean;
  includesAiFeatures: boolean;
  isPopular: boolean;
  isActive: boolean;
  displayOrder: number;
  features: string[];
  paddlePriceId: string | null;
}

export interface SubscriptionPlanGroup {
  tierSlug: SubscriptionTier;
  tierName: string;
  monthlyCredits: number;
  monthlyPlan: SubscriptionPlan;
  annualPlan: SubscriptionPlan;
  features: string[];
}

// ============================================================================
// CREDIT PACKS
// ============================================================================

export interface CreditPack {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  credits: number;
  price: number;
  currency: string;
  badgeText: string | null;
  badgeColor: string;
  isPopular: boolean;
  isActive: boolean;
  displayOrder: number;
  paddlePriceId: string | null;
  pricePerCredit: number; // computed
}

// ============================================================================
// DATABASE ROW CONVERTERS
// ============================================================================

export function dbRowToCreditBalance(
  row: Record<string, unknown>
): CreditBalance {
  const subscriptionCredits = Number(row.subscription_credits || 0);
  const subscriptionCreditsUsed = Number(row.subscription_credits_used || 0);
  const subscriptionRemaining = Math.max(
    subscriptionCredits - subscriptionCreditsUsed,
    0
  );
  const topupCredits = Number(row.topup_credits || 0);

  const cycleEnd = row.subscription_cycle_end
    ? new Date(String(row.subscription_cycle_end))
    : null;
  const now = new Date();
  const daysRemaining = cycleEnd
    ? Math.max(
        0,
        Math.ceil((cycleEnd.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      )
    : null;

  return {
    customerId: String(row.customer_id),
    subscriptionCredits,
    subscriptionCreditsUsed,
    subscriptionRemaining,
    topupCredits,
    totalAvailable: Number(
      row.total_available || subscriptionRemaining + topupCredits
    ),
    currentTier: (row.current_tier as SubscriptionTier) || "free",
    cycleStart: row.subscription_cycle_start
      ? String(row.subscription_cycle_start)
      : null,
    cycleEnd: row.subscription_cycle_end
      ? String(row.subscription_cycle_end)
      : null,
    daysRemaining,
  };
}

export function dbRowToCreditTransaction(
  row: Record<string, unknown>
): CreditTransaction {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    transactionType: row.transaction_type as TransactionType,
    creditsDelta: Number(row.credits_delta),
    creditsBefore: Number(row.credits_before),
    creditsAfter: Number(row.credits_after),
    sourceType: row.source_type ? String(row.source_type) : null,
    sourceId: row.source_id ? String(row.source_id) : null,
    feature: row.feature ? (row.feature as FeatureType) : null,
    description: row.description ? String(row.description) : null,
    metadata: (row.metadata as Record<string, unknown>) || {},
    createdAt: String(row.created_at),
  };
}

export function dbRowToSubscriptionPlan(
  row: Record<string, unknown>
): SubscriptionPlan {
  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: row.description ? String(row.description) : null,
    price: Number(row.price),
    currency: String(row.currency || "USD"),
    billingInterval: row.billing_interval as BillingInterval,
    tierSlug: (row.tier_slug as SubscriptionTier) || "starter",
    monthlyCredits: Number(row.monthly_credits || 0),
    discountPercent: Number(row.discount_percent || 0),
    storeDiscountPercent: Number(row.store_discount_percent || 0),
    hasExclusiveAccess: Boolean(row.has_exclusive_access),
    hasPrioritySupport: Boolean(row.has_priority_support),
    includesAiFeatures: Boolean(row.includes_ai_features),
    isPopular: Boolean(row.is_popular),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order || 0),
    features: Array.isArray(row.features) ? row.features : [],
    paddlePriceId: row.paddle_price_id ? String(row.paddle_price_id) : null,
  };
}

export function dbRowToCreditPack(row: Record<string, unknown>): CreditPack {
  const credits = Number(row.credits);
  const price = Number(row.price);

  return {
    id: String(row.id),
    name: String(row.name),
    slug: String(row.slug),
    description: row.description ? String(row.description) : null,
    credits,
    price,
    currency: String(row.currency || "USD"),
    badgeText: row.badge_text ? String(row.badge_text) : null,
    badgeColor: String(row.badge_color || "#6366f1"),
    isPopular: Boolean(row.is_popular),
    isActive: Boolean(row.is_active),
    displayOrder: Number(row.display_order || 0),
    paddlePriceId: row.paddle_price_id ? String(row.paddle_price_id) : null,
    pricePerCredit: credits > 0 ? price / credits : 0,
  };
}
