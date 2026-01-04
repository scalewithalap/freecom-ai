/**
 * Credits Library Index
 * Re-export all credit system exports
 */

// Types
export type {
  SubscriptionTier,
  BillingInterval,
  CreditBalance,
  TransactionType,
  FeatureType,
  CreditTransaction,
  ConsumeResult,
  FeatureAccessResult,
  SubscriptionPlan,
  SubscriptionPlanGroup,
  CreditPack,
} from "./types";

// Type converters
export {
  dbRowToCreditBalance,
  dbRowToCreditTransaction,
  dbRowToSubscriptionPlan,
  dbRowToCreditPack,
} from "./types";

// Constants
export {
  TIER_CREDITS,
  TIER_FEATURES,
  FEATURE_INFO,
  TIER_INFO,
  PRICING_CONFIG,
  CREDIT_PACK_DEFAULTS,
  CREDIT_THRESHOLDS,
  canTierAccessFeature,
  getMinTierForFeature,
  getCreditsForTier,
  hasPrioritySupport,
  hasExclusiveAccess,
  getStoreDiscount,
  compareTiers,
  isTierHigher,
} from "./constants";

// Service functions
export {
  getCreditBalance,
  getCreditBalanceByClerkId,
  consumeCredit,
  canUseFeature,
  grantSubscriptionCredits,
  cancelSubscriptionCredits,
  addTopupCredits,
  adminAdjustCredits,
  getCreditHistory,
  getSubscriptionPlans,
  getSubscriptionPlanBySlug,
  getCreditPacks,
  getCreditPackBySlug,
  getUsageSummary,
} from "./credit-service";
