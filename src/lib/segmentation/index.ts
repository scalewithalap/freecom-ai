// Customer Segmentation Library
// RFM Analysis, CLV Calculation, and Auto-Tagging

import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  RECENCY_THRESHOLDS,
  FREQUENCY_THRESHOLDS,
  MONETARY_THRESHOLDS,
  RFM_SEGMENT_NAMES,
  AUTO_TAG_RULES,
  CLV_CONFIG,
  SEGMENT_TIERS,
  type SegmentTier,
} from "./constants";

// Re-export constants for convenience
export * from "./constants";

// ============================================
// TYPES
// ============================================

export interface RFMScores {
  recency: number;
  frequency: number;
  monetary: number;
  rfmScore: string; // Composite like "555"
  rfmSegment: string; // Human-readable like "Champions"
}

export interface CustomerSegmentData {
  userId: string;
  email?: string;
  tags: string[];
  segmentTier: SegmentTier;
  rfmScores: RFMScores;
  lifetimeValue: number;
  clvScore: number;
  avgOrderValue: number;
  totalOrders: number;
  daysSinceLastPurchase: number;
  purchaseFrequencyDays: number;
  firstPurchaseAt: string | null;
  lastPurchaseAt: string | null;
}

export interface CustomerOrderStats {
  customerId: string;
  customerEmail?: string;
  totalOrders: number;
  totalSpent: number;
  avgOrderValue: number;
  firstOrderDate: string | null;
  lastOrderDate: string | null;
  daysSinceLastOrder: number;
  purchaseFrequencyDays: number;
}

// ============================================
// RFM SCORING FUNCTIONS
// ============================================

/**
 * Calculate Recency score (1-5) based on days since last purchase
 * Lower days = higher score
 */
export function calculateRecencyScore(daysSinceLastPurchase: number): number {
  if (daysSinceLastPurchase <= 0) return 5; // Just purchased

  for (const [score, threshold] of Object.entries(RECENCY_THRESHOLDS).sort(
    ([a], [b]) => Number(b) - Number(a)
  )) {
    if (daysSinceLastPurchase <= threshold) {
      return Number(score);
    }
  }
  return 0; // Very old or never purchased
}

/**
 * Calculate Frequency score (1-5) based on order count
 * More orders = higher score
 */
export function calculateFrequencyScore(orderCount: number): number {
  if (orderCount <= 0) return 0;

  for (const [score, threshold] of Object.entries(FREQUENCY_THRESHOLDS).sort(
    ([a], [b]) => Number(b) - Number(a)
  )) {
    if (orderCount >= threshold) {
      return Number(score);
    }
  }
  return 1; // At least 1 order
}

/**
 * Calculate Monetary score (1-5) based on lifetime value
 * Higher spending = higher score
 */
export function calculateMonetaryScore(lifetimeValue: number): number {
  if (lifetimeValue <= 0) return 0;

  for (const [score, threshold] of Object.entries(MONETARY_THRESHOLDS).sort(
    ([a], [b]) => Number(b) - Number(a)
  )) {
    if (lifetimeValue >= threshold) {
      return Number(score);
    }
  }
  return 1; // Some spending
}

/**
 * Calculate complete RFM scores for a customer
 */
export function calculateRFMScores(
  daysSinceLastPurchase: number,
  orderCount: number,
  lifetimeValue: number
): RFMScores {
  const recency = calculateRecencyScore(daysSinceLastPurchase);
  const frequency = calculateFrequencyScore(orderCount);
  const monetary = calculateMonetaryScore(lifetimeValue);

  const rfmScore = `${recency}${frequency}${monetary}`;
  const rfmSegment = RFM_SEGMENT_NAMES[rfmScore] || "Other";

  return {
    recency,
    frequency,
    monetary,
    rfmScore,
    rfmSegment,
  };
}

// ============================================
// CLV CALCULATION
// ============================================

/**
 * Calculate Customer Lifetime Value (CLV)
 * Uses a simplified model based on historical purchase data and RFM scores
 */
export function calculateCLV(
  avgOrderValue: number,
  purchaseFrequencyPerYear: number,
  rfmScores: RFMScores
): number {
  if (avgOrderValue <= 0 || purchaseFrequencyPerYear <= 0) {
    return 0;
  }

  // Base CLV = AOV * Purchase Frequency * Lifespan
  const lifespanYears = CLV_CONFIG.averageLifespanMonths / 12;
  const baseCLV = avgOrderValue * purchaseFrequencyPerYear * lifespanYears;

  // Apply RFM-based adjustment
  const rfmAverage =
    (rfmScores.recency + rfmScores.frequency + rfmScores.monetary) / 3;
  const rfmMultiplier = rfmAverage / 5; // 0-1 scale

  // Weight the CLV by RFM scores
  const weightedCLV =
    baseCLV *
    ((CLV_CONFIG.recencyWeight * rfmScores.recency) / 5 +
      (CLV_CONFIG.frequencyWeight * rfmScores.frequency) / 5 +
      (CLV_CONFIG.monetaryWeight * rfmScores.monetary) / 5);

  // Apply discount rate (NPV adjustment)
  const discountedCLV = weightedCLV / (1 + CLV_CONFIG.discountRate);

  return Math.round(discountedCLV * 100) / 100;
}

// ============================================
// SEGMENT TIER ASSIGNMENT
// ============================================

/**
 * Determine the segment tier based on RFM scores and other factors
 */
export function determineSegmentTier(
  rfmScores: RFMScores,
  orderCount: number,
  daysSinceLastPurchase: number,
  lifetimeValue: number
): SegmentTier {
  const { recency, frequency, monetary } = rfmScores;

  // VIP: Top tier - high in all categories with exceptional value
  if (recency >= 4 && frequency >= 5 && monetary >= 5 && lifetimeValue >= 500) {
    return "vip";
  }

  // Champion: Best customers overall
  if (recency >= 4 && frequency >= 4 && monetary >= 4) {
    return "champion";
  }

  // Loyal: Regular customers with good history
  if (frequency >= 4 && monetary >= 3) {
    return "loyal";
  }

  // Potential: Recent customers showing promise
  if (recency >= 4 && frequency >= 2 && monetary >= 2) {
    return "potential";
  }

  // New: First-time buyers within 30 days
  if (orderCount <= 1 && daysSinceLastPurchase <= 30) {
    return "new";
  }

  // At Risk: Previously good, now slipping
  if (recency <= 2 && frequency >= 2) {
    return "at_risk";
  }

  // Dormant: Long inactive period
  if (daysSinceLastPurchase >= 120 && daysSinceLastPurchase < 180) {
    return "dormant";
  }

  // Lost: Very long inactive period
  if (daysSinceLastPurchase >= 180 || recency === 0) {
    return "lost";
  }

  // Default to potential if no other tier matches
  return "potential";
}

// ============================================
// AUTO-TAGGING
// ============================================

/**
 * Generate tags for a customer based on auto-tagging rules
 */
export function generateAutoTags(
  lifetimeValue: number,
  orderCount: number,
  daysSinceLastPurchase: number,
  rfmScores: RFMScores,
  isSubscriber: boolean
): string[] {
  const tags: Set<string> = new Set();

  for (const rule of AUTO_TAG_RULES) {
    const { conditions } = rule;
    let matches = true;

    // Check LTV conditions
    if (conditions.minLTV !== undefined && lifetimeValue < conditions.minLTV) {
      matches = false;
    }
    if (conditions.maxLTV !== undefined && lifetimeValue > conditions.maxLTV) {
      matches = false;
    }

    // Check order count conditions
    if (
      conditions.minOrders !== undefined &&
      orderCount < conditions.minOrders
    ) {
      matches = false;
    }
    if (
      conditions.maxOrders !== undefined &&
      orderCount > conditions.maxOrders
    ) {
      matches = false;
    }

    // Check days since purchase conditions
    if (
      conditions.minDaysSincePurchase !== undefined &&
      daysSinceLastPurchase < conditions.minDaysSincePurchase
    ) {
      matches = false;
    }
    if (
      conditions.maxDaysSincePurchase !== undefined &&
      daysSinceLastPurchase > conditions.maxDaysSincePurchase
    ) {
      matches = false;
    }

    // Check RFM score conditions
    if (
      conditions.minRecencyScore !== undefined &&
      rfmScores.recency < conditions.minRecencyScore
    ) {
      matches = false;
    }
    if (
      conditions.maxRecencyScore !== undefined &&
      rfmScores.recency > conditions.maxRecencyScore
    ) {
      matches = false;
    }
    if (
      conditions.minFrequencyScore !== undefined &&
      rfmScores.frequency < conditions.minFrequencyScore
    ) {
      matches = false;
    }
    if (
      conditions.maxFrequencyScore !== undefined &&
      rfmScores.frequency > conditions.maxFrequencyScore
    ) {
      matches = false;
    }
    if (
      conditions.minMonetaryScore !== undefined &&
      rfmScores.monetary < conditions.minMonetaryScore
    ) {
      matches = false;
    }
    if (
      conditions.maxMonetaryScore !== undefined &&
      rfmScores.monetary > conditions.maxMonetaryScore
    ) {
      matches = false;
    }

    // Check subscriber condition
    if (
      conditions.isSubscriber !== undefined &&
      isSubscriber !== conditions.isSubscriber
    ) {
      matches = false;
    }

    if (matches) {
      tags.add(rule.tag);
    }
  }

  return Array.from(tags);
}

// ============================================
// CUSTOMER ANALYTICS
// ============================================

/**
 * Fetch order statistics for a single customer
 */
export async function getCustomerOrderStats(
  customerId: string
): Promise<CustomerOrderStats | null> {
  const supabase = createServerSupabaseClient();

  const { data: customer } = await (supabase as any)
    .from("customers")
    .select("id, clerk_id, email")
    .eq("id", customerId)
    .single();

  if (!customer) return null;

  const { data: orders } = await (supabase as any)
    .from("orders")
    .select("total, created_at, status")
    .eq("customer_id", customerId)
    .eq("status", "completed")
    .order("created_at", { ascending: true });

  if (!orders || orders.length === 0) {
    return {
      customerId,
      customerEmail: customer.email,
      totalOrders: 0,
      totalSpent: 0,
      avgOrderValue: 0,
      firstOrderDate: null,
      lastOrderDate: null,
      daysSinceLastOrder: 999,
      purchaseFrequencyDays: 0,
    };
  }

  const totalSpent = orders.reduce(
    (sum: number, o: { total: string }) => sum + parseFloat(o.total),
    0
  );
  const totalOrders = orders.length;
  const avgOrderValue = totalSpent / totalOrders;

  const firstOrderDate = orders[0].created_at;
  const lastOrderDate = orders[orders.length - 1].created_at;

  const daysSinceLastOrder = Math.floor(
    (Date.now() - new Date(lastOrderDate).getTime()) / (1000 * 60 * 60 * 24)
  );

  // Calculate purchase frequency (avg days between orders)
  let purchaseFrequencyDays = 0;
  if (totalOrders > 1) {
    const firstDate = new Date(firstOrderDate).getTime();
    const lastDate = new Date(lastOrderDate).getTime();
    const totalDays = (lastDate - firstDate) / (1000 * 60 * 60 * 24);
    purchaseFrequencyDays = Math.round(totalDays / (totalOrders - 1));
  }

  return {
    customerId,
    customerEmail: customer.email,
    totalOrders,
    totalSpent,
    avgOrderValue,
    firstOrderDate,
    lastOrderDate,
    daysSinceLastOrder,
    purchaseFrequencyDays,
  };
}

/**
 * Calculate and update segment data for a single customer
 */
export async function updateCustomerSegment(
  customerId: string
): Promise<CustomerSegmentData | null> {
  const stats = await getCustomerOrderStats(customerId);
  if (!stats) return null;

  const supabase = createServerSupabaseClient();

  // Check if customer is an email subscriber

  const { data: subscriber } = await (supabase as any)
    .from("email_subscribers")
    .select("id")
    .eq("email", stats.customerEmail)
    .eq("is_subscribed", true)
    .single();

  const isSubscriber = !!subscriber;

  // Calculate RFM scores
  const rfmScores = calculateRFMScores(
    stats.daysSinceLastOrder,
    stats.totalOrders,
    stats.totalSpent
  );

  // Calculate CLV
  const purchaseFrequencyPerYear =
    stats.purchaseFrequencyDays > 0
      ? 365 / stats.purchaseFrequencyDays
      : stats.totalOrders > 0
        ? 1
        : 0;

  const clvScore = calculateCLV(
    stats.avgOrderValue,
    purchaseFrequencyPerYear,
    rfmScores
  );

  // Determine segment tier
  const segmentTier = determineSegmentTier(
    rfmScores,
    stats.totalOrders,
    stats.daysSinceLastOrder,
    stats.totalSpent
  );

  // Generate auto tags
  const tags = generateAutoTags(
    stats.totalSpent,
    stats.totalOrders,
    stats.daysSinceLastOrder,
    rfmScores,
    isSubscriber
  );

  // Upsert customer segment data

  await (supabase as any).from("customer_segments").upsert(
    {
      user_id: customerId,
      customer_email: stats.customerEmail,
      tags,
      segment_tier: segmentTier,
      rfm_segment: rfmScores.rfmSegment,
      recency_score: rfmScores.recency,
      frequency_score: rfmScores.frequency,
      monetary_score: rfmScores.monetary,
      lifetime_value: stats.totalSpent,
      clv_score: clvScore,
      avg_order_value: stats.avgOrderValue,
      total_orders: stats.totalOrders,
      days_since_last_purchase: stats.daysSinceLastOrder,
      purchase_frequency_days: stats.purchaseFrequencyDays,
      first_purchase_at: stats.firstOrderDate,
      last_purchase_at: stats.lastOrderDate,
      is_subscriber: isSubscriber,
      last_calculated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" }
  );

  return {
    userId: customerId,
    email: stats.customerEmail,
    tags,
    segmentTier,
    rfmScores,
    lifetimeValue: stats.totalSpent,
    clvScore,
    avgOrderValue: stats.avgOrderValue,
    totalOrders: stats.totalOrders,
    daysSinceLastPurchase: stats.daysSinceLastOrder,
    purchaseFrequencyDays: stats.purchaseFrequencyDays,
    firstPurchaseAt: stats.firstOrderDate,
    lastPurchaseAt: stats.lastOrderDate,
  };
}

/**
 * Bulk recalculate segments for all customers
 * Returns count of customers processed
 */
export async function bulkRecalculateSegments(): Promise<{
  processed: number;
  errors: number;
}> {
  const supabase = createServerSupabaseClient();

  // Get all customers

  const { data: customers } = await (supabase as any)
    .from("customers")
    .select("id");

  if (!customers || customers.length === 0) {
    return { processed: 0, errors: 0 };
  }

  let processed = 0;
  let errors = 0;

  for (const customer of customers) {
    try {
      await updateCustomerSegment(customer.id);
      processed++;
    } catch (error) {
      console.error(`Error processing customer ${customer.id}:`, error);
      errors++;
    }
  }

  return { processed, errors };
}

/**
 * Get segment statistics
 */
export async function getSegmentStatistics(): Promise<{
  totalCustomers: number;
  byTier: Record<string, number>;
  avgCLV: number;
  totalLTV: number;
}> {
  const supabase = createServerSupabaseClient();

  const { data: segments } = await (supabase as any)
    .from("customer_segments")
    .select("segment_tier, clv_score, lifetime_value");

  if (!segments || segments.length === 0) {
    return {
      totalCustomers: 0,
      byTier: {},
      avgCLV: 0,
      totalLTV: 0,
    };
  }

  const byTier: Record<string, number> = {};
  let totalCLV = 0;
  let totalLTV = 0;

  for (const segment of segments) {
    const tier = segment.segment_tier || "unknown";
    byTier[tier] = (byTier[tier] || 0) + 1;
    totalCLV += segment.clv_score || 0;
    totalLTV += parseFloat(segment.lifetime_value) || 0;
  }

  return {
    totalCustomers: segments.length,
    byTier,
    avgCLV: Math.round((totalCLV / segments.length) * 100) / 100,
    totalLTV: Math.round(totalLTV * 100) / 100,
  };
}

/**
 * Get segment tier label with formatting
 */
export function getSegmentTierLabel(tier: SegmentTier): {
  name: string;
  color: string;
  bgColor: string;
} {
  const config = SEGMENT_TIERS[tier];
  return {
    name: config?.name || tier,
    color: config?.color || "text-gray-600",
    bgColor: config?.bgColor || "bg-gray-100",
  };
}
