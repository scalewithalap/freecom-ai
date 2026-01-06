/**
 * Credit Service
 * Core credit operations for the AI Studio monetization system
 */

import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  type CreditBalance,
  type CreditTransaction,
  type ConsumeResult,
  type FeatureAccessResult,
  type SubscriptionPlan,
  type CreditPack,
  type SubscriptionTier,
  type FeatureType,
  dbRowToCreditBalance,
  dbRowToCreditTransaction,
  dbRowToSubscriptionPlan,
  dbRowToCreditPack,
} from "./types";
import { TIER_FEATURES, FEATURE_INFO, getCreditsForTier } from "./constants";

// ============================================================================
// CREDIT BALANCE OPERATIONS
// ============================================================================

/**
 * Get customer's credit balance
 */
export async function getCreditBalance(
  customerId: string
): Promise<CreditBalance | null> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("customer_credits")
    .select("*")
    .eq("customer_id", customerId)
    .single();

  if (error || !data) {
    // Return default balance for customers without a credit record
    return {
      customerId,
      subscriptionCredits: 0,
      subscriptionCreditsUsed: 0,
      subscriptionRemaining: 0,
      topupCredits: 0,
      totalAvailable: 0,
      currentTier: "free",
      cycleStart: null,
      cycleEnd: null,
      daysRemaining: null,
    };
  }

  return dbRowToCreditBalance(data as Record<string, unknown>);
}

/**
 * Get credit balance by Clerk user ID
 */
export async function getCreditBalanceByClerkId(
  clerkId: string
): Promise<CreditBalance | null> {
  const supabase = createServerSupabaseClient();

  // First get the customer ID
  const { data: customer } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("customers")
    .select("id")
    .eq("clerk_id", clerkId)
    .single();

  if (!customer) {
    return null;
  }

  return getCreditBalance(customer.id);
}

// ============================================================================
// CREDIT CONSUMPTION
// ============================================================================

/**
 * Consume credits for an AI generation
 * Returns success/failure and remaining credits
 */
export async function consumeCredit(
  customerId: string,
  feature: FeatureType,
  credits: number
): Promise<ConsumeResult> {
  const supabase = createServerSupabaseClient();

  // Call the database function
  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  ).rpc("consume_credit", {
    p_customer_id: customerId,
    p_feature: feature,
    p_credits: credits,
  });

  if (error) {
    console.error("Error consuming credit:", error);
    return {
      success: false,
      creditsRemaining: 0,
      errorMessage: "Failed to consume credit!",
    };
  }

  const result = data?.[0];

  if (!result) {
    return {
      success: false,
      creditsRemaining: 0,
      errorMessage: "No response from credits!",
    };
  }

  return {
    success: result.success,
    creditsRemaining: result.credits_remaining,
    errorMessage: result.error_message || undefined,
  };
}

/**
 * Check if customer can use a feature (has credits and tier access)
 */
export async function canUseFeature(
  customerId: string,
  feature: FeatureType
): Promise<FeatureAccessResult> {
  const balance = await getCreditBalance(customerId);

  if (!balance) {
    return {
      allowed: false,
      creditsAvailable: 0,
      reason: "No credits found!",
    };
  }

  // Check if tier allows this feature
  const tierFeatures = TIER_FEATURES[balance.currentTier];
  if (!tierFeatures.includes(feature)) {
    const featureInfo = FEATURE_INFO[feature];
    return {
      allowed: false,
      creditsAvailable: balance.totalAvailable,
      reason: `${featureInfo.name} requires ${featureInfo.minTier} Plan or higher`,
    };
  }

  // Check if has credits (support_chat is free)
  const creditsNeeded = FEATURE_INFO[feature].creditsPerUse;
  if (creditsNeeded > 0 && balance.totalAvailable < creditsNeeded) {
    return {
      allowed: false,
      creditsAvailable: balance.totalAvailable,
      reason: "Insufficient credits!",
    };
  }

  return {
    allowed: true,
    creditsAvailable: balance.totalAvailable,
  };
}

// ============================================================================
// SUBSCRIPTION CREDIT GRANTING
// ============================================================================

/**
 * Grant subscription credits (called on subscription start/renewal)
 */
export async function grantSubscriptionCredits(
  customerId: string,
  tier: SubscriptionTier,
  cycleStart: Date,
  cycleEnd: Date
): Promise<void> {
  const supabase = createServerSupabaseClient();
  const credits = getCreditsForTier(tier);

  await (supabase as ReturnType<typeof createServerSupabaseClient>).rpc(
    "grant_subscription_credits",
    {
      p_customer_id: customerId,
      p_tier: tier,
      p_credits: credits,
      p_cycle_start: cycleStart.toISOString(),
      p_cycle_end: cycleEnd.toISOString(),
    }
  );
}

/**
 * Reset subscription on cancellation
 */
export async function cancelSubscriptionCredits(
  customerId: string
): Promise<void> {
  const supabase = createServerSupabaseClient();

  await (supabase as ReturnType<typeof createServerSupabaseClient>)
    .from("customer_credits")
    .update({
      current_tier: "free",
      subscription_credits: 0,
      subscription_credits_used: 0,
      subscription_cycle_start: null,
      subscription_cycle_end: null,
      updated_at: new Date().toISOString(),
    })
    .eq("customer_id", customerId);
}

// ============================================================================
// TOP-UP CREDITS
// ============================================================================

/**
 * Add top-up credits after purchase
 */
export async function addTopupCredits(
  customerId: string,
  credits: number,
  sourceId: string
): Promise<void> {
  const supabase = createServerSupabaseClient();

  await (supabase as ReturnType<typeof createServerSupabaseClient>).rpc(
    "add_topup_credits",
    {
      p_customer_id: customerId,
      p_credits: credits,
      p_source_id: sourceId,
    }
  );
}

// ============================================================================
// ADMIN OPERATIONS
// ============================================================================

/**
 * Admin credit adjustment
 */
export async function adminAdjustCredits(
  customerId: string,
  creditsDelta: number,
  reason: string
): Promise<void> {
  const supabase = createServerSupabaseClient();

  await (supabase as ReturnType<typeof createServerSupabaseClient>).rpc(
    "admin_adjust_credits",
    {
      p_customer_id: customerId,
      p_credits_delta: creditsDelta,
      p_reason: reason,
    }
  );
}

// ============================================================================
// CREDIT HISTORY
// ============================================================================

/**
 * Get credit transaction history
 */
export async function getCreditHistory(
  customerId: string,
  limit: number = 50
): Promise<CreditTransaction[]> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("credit_transactions")
    .select("*")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) {
    return [];
  }

  return data.map((row) =>
    dbRowToCreditTransaction(row as Record<string, unknown>)
  );
}

// ============================================================================
// SUBSCRIPTION PLANS
// ============================================================================

/**
 * Get all active subscription plans
 */
export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("subscription_plans")
    .select("*")
    .eq("is_active", true)
    .eq("includes_ai_features", true)
    .order("display_order", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((row) =>
    dbRowToSubscriptionPlan(row as Record<string, unknown>)
  );
}

/**
 * Get subscription plan by slug
 */
export async function getSubscriptionPlanBySlug(
  slug: string
): Promise<SubscriptionPlan | null> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("subscription_plans")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    return null;
  }

  return dbRowToSubscriptionPlan(data as Record<string, unknown>);
}

// ============================================================================
// CREDIT PACKS
// ============================================================================

/**
 * Get all active credit packs
 */
export async function getCreditPacks(): Promise<CreditPack[]> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("credit_packs")
    .select("*")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  if (error || !data) {
    return [];
  }

  return data.map((row) => dbRowToCreditPack(row as Record<string, unknown>));
}

/**
 * Get credit pack by slug
 */
export async function getCreditPackBySlug(
  slug: string
): Promise<CreditPack | null> {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("credit_packs")
    .select("*")
    .eq("slug", slug)
    .single();

  if (error || !data) {
    return null;
  }

  return dbRowToCreditPack(data as Record<string, unknown>);
}

// ============================================================================
// USAGE ANALYTICS
// ============================================================================

/**
 * Get usage summary for a customer
 */
export async function getUsageSummary(customerId: string): Promise<{
  totalGenerations: number;
  cycleGenerations: number;
  byFeature: Record<FeatureType, number>;
}> {
  const supabase = createServerSupabaseClient();

  // Get credit balance for cycle dates
  const balance = await getCreditBalance(customerId);

  // Get all-time count
  const { count: totalGenerations } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("ai_generations")
    .select("*", { count: "exact", head: true })
    .eq("customer_id", customerId);

  // Get cycle count
  let cycleGenerations = 0;
  if (balance?.cycleStart) {
    const { count } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("ai_generations")
      .select("*", { count: "exact", head: true })
      .eq("customer_id", customerId)
      .gte("created_at", balance.cycleStart);
    cycleGenerations = count || 0;
  }

  // Get by feature
  const { data: featureData } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("ai_generations")
    .select("feature")
    .eq("customer_id", customerId);

  const byFeature: Record<FeatureType, number> = {
    content_studio: 0,
    business_brain: 0,
    prompt_library: 0,
    document_review: 0,
    support_chat: 0,
    idea_audit: 0,
    // New AI Modules
    virtual_studio: 0,
    cinematic_creator: 0,
    growth_engine: 0,
    audio_lab: 0,
  };

  if (featureData) {
    for (const row of featureData) {
      const feature = row.feature as FeatureType;
      if (feature in byFeature) {
        byFeature[feature]++;
      }
    }
  }

  return {
    totalGenerations: totalGenerations || 0,
    cycleGenerations,
    byFeature,
  };
}
