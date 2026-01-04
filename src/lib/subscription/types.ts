/**
 * Subscription Types
 * Type definitions for the subscription system
 */

export type SubscriptionStatus =
  | "active"
  | "paused"
  | "past_due"
  | "cancelled"
  | "trialing"
  | "expired";

export type BillingInterval = "month" | "year";

export interface SubscriptionPlan {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  currency: string;
  billingInterval: BillingInterval;
  billingIntervalCount: number;
  paddlePriceId: string | null;
  discountPercent: number;
  features: string[];
  isActive: boolean;
  isPopular: boolean;
  // Additional fields for pricing page
  tierSlug: string;
  monthlyCredits: number;
  storeDiscountPercent: number;
  hasPrioritySupport: boolean;
  hasEarlyAccess: boolean;
  hasPremiumProducts: boolean;
  hasExclusiveAccess: boolean;
  includesAiFeatures: boolean;
}

export interface Subscription {
  id: string;
  customerId: string;
  planId: string | null;
  paddleSubscriptionId: string | null;
  paddleCustomerId: string | null;
  status: SubscriptionStatus;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelledAt: string | null;
  cancelAtPeriodEnd: boolean;
  pausedAt: string | null;
  resumedAt: string | null;
  failedPaymentCount: number;
  gracePeriodEndsAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionWithPlan extends Subscription {
  plan: SubscriptionPlan | null;
}

export interface SubscriptionEvent {
  id: string;
  subscriptionId: string | null;
  customerId: string | null;
  eventType: string;
  paddleEventId: string | null;
  oldStatus: string | null;
  newStatus: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface SubscriptionStatusInfo {
  isSubscriber: boolean;
  subscription: SubscriptionWithPlan | null;
  discountPercent: number;
  canAccessExclusive: boolean;
  isInGracePeriod: boolean;
  gracePeriodEndsAt: string | null;
}

// Paddle subscription webhook event types
export type PaddleSubscriptionEventType =
  | "subscription.created"
  | "subscription.updated"
  | "subscription.cancelled"
  | "subscription.paused"
  | "subscription.resumed"
  | "subscription.past_due"
  | "subscription.activated";

export interface PaddleSubscriptionData {
  id: string;
  status: string;
  customer_id: string;
  current_billing_period?: {
    starts_at: string;
    ends_at: string;
  };
  items?: Array<{
    price: {
      id: string;
      product_id: string;
    };
    quantity: number;
  }>;
  custom_data?: {
    clerk_id?: string;
    plan_slug?: string;
  };
  scheduled_change?: {
    action: string;
    effective_at: string;
  } | null;
  paused_at?: string | null;
}

// Helper to convert DB row to SubscriptionPlan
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
    billingIntervalCount: Number(row.billing_interval_count || 1),
    paddlePriceId: row.paddle_price_id ? String(row.paddle_price_id) : null,
    discountPercent: Number(row.discount_percent || 10),
    features: Array.isArray(row.features) ? row.features : [],
    isActive: Boolean(row.is_active),
    isPopular: Boolean(row.is_popular),
    // Additional fields
    tierSlug: String(row.tier_slug || "starter"),
    monthlyCredits: Number(row.monthly_credits || 0),
    storeDiscountPercent: Number(row.store_discount_percent || 0),
    hasPrioritySupport: Boolean(row.has_priority_support),
    hasEarlyAccess: Boolean(row.has_early_access),
    hasPremiumProducts: Boolean(row.has_premium_products_access),
    hasExclusiveAccess: Boolean(row.has_exclusive_access),
    includesAiFeatures: Boolean(row.includes_ai_features),
  };
}

// Helper to convert DB row to Subscription
export function dbRowToSubscription(
  row: Record<string, unknown>
): Subscription {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    planId: row.plan_id ? String(row.plan_id) : null,
    paddleSubscriptionId: row.paddle_subscription_id
      ? String(row.paddle_subscription_id)
      : null,
    paddleCustomerId: row.paddle_customer_id
      ? String(row.paddle_customer_id)
      : null,
    status: row.status as SubscriptionStatus,
    currentPeriodStart: row.current_period_start
      ? String(row.current_period_start)
      : null,
    currentPeriodEnd: row.current_period_end
      ? String(row.current_period_end)
      : null,
    cancelledAt: row.cancelled_at ? String(row.cancelled_at) : null,
    cancelAtPeriodEnd: Boolean(row.cancel_at_period_end),
    pausedAt: row.paused_at ? String(row.paused_at) : null,
    resumedAt: row.resumed_at ? String(row.resumed_at) : null,
    failedPaymentCount: Number(row.failed_payment_count || 0),
    gracePeriodEndsAt: row.grace_period_ends_at
      ? String(row.grace_period_ends_at)
      : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}
