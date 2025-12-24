// RFM Analysis and Customer Segmentation Constants

// ============================================
// RFM SCORE THRESHOLDS
// ============================================

/**
 * Recency Thresholds (days since last purchase)
 * Lower is better - more recent customers score higher
 */
export const RECENCY_THRESHOLDS = {
  5: 30, // Within 30 days = score 5
  4: 60, // 31-60 days = score 4
  3: 90, // 61-90 days = score 3
  2: 180, // 91-180 days = score 2
  1: 365, // 181-365 days = score 1
  // > 365 days = score 0
};

/**
 * Frequency Thresholds (number of orders)
 * Higher is better - more orders = higher score
 */
export const FREQUENCY_THRESHOLDS = {
  5: 10, // 10+ orders = score 5
  4: 5, // 5-9 orders = score 4
  3: 3, // 3-4 orders = score 3
  2: 2, // 2 orders = score 2
  1: 1, // 1 order = score 1
  // 0 orders = score 0
};

/**
 * Monetary Thresholds (total lifetime value in $)
 * Higher is better - more spending = higher score
 */
export const MONETARY_THRESHOLDS = {
  5: 500, // $500+ = score 5
  4: 250, // $250-499 = score 4
  3: 100, // $100-249 = score 3
  2: 50, // $50-99 = score 2
  1: 1, // $1-49 = score 1
  // $0 = score 0
};

// ============================================
// SEGMENT TIER DEFINITIONS
// ============================================

export type SegmentTier =
  | "vip"
  | "champion"
  | "loyal"
  | "potential"
  | "new"
  | "at_risk"
  | "dormant"
  | "lost";

export interface SegmentTierConfig {
  name: string;
  description: string;
  color: string;
  bgColor: string;
  minRFM?: { r?: number; f?: number; m?: number };
  maxRFM?: { r?: number; f?: number; m?: number };
  priority: number;
}

/**
 * Segment tier configurations for UI display and classification
 */
export const SEGMENT_TIERS: Record<SegmentTier, SegmentTierConfig> = {
  vip: {
    name: "VIP",
    description: "Top tier customers with exceptional value",
    color: "text-amber-600",
    bgColor: "bg-amber-100",
    minRFM: { r: 4, f: 5, m: 5 },
    priority: 100,
  },
  champion: {
    name: "Champion",
    description: "Best customers - recent, frequent, high spenders",
    color: "text-green-600",
    bgColor: "bg-green-100",
    minRFM: { r: 4, f: 4, m: 4 },
    priority: 95,
  },
  loyal: {
    name: "Loyal",
    description: "Regular customers with consistent activity",
    color: "text-blue-600",
    bgColor: "bg-blue-100",
    minRFM: { f: 4, m: 3 },
    priority: 80,
  },
  potential: {
    name: "Potential",
    description: "Recent customers with growth potential",
    color: "text-purple-600",
    bgColor: "bg-purple-100",
    minRFM: { r: 4, f: 2, m: 2 },
    priority: 70,
  },
  new: {
    name: "New",
    description: "First-time buyers within 30 days",
    color: "text-cyan-600",
    bgColor: "bg-cyan-100",
    priority: 60,
  },
  at_risk: {
    name: "At Risk",
    description: "Previously active, showing decline",
    color: "text-orange-600",
    bgColor: "bg-orange-100",
    minRFM: { f: 2 },
    maxRFM: { r: 2 },
    priority: 50,
  },
  dormant: {
    name: "Dormant",
    description: "No activity for extended period",
    color: "text-red-600",
    bgColor: "bg-red-100",
    maxRFM: { r: 1 },
    priority: 40,
  },
  lost: {
    name: "Lost",
    description: "No activity for very long period",
    color: "text-gray-600",
    bgColor: "bg-gray-100",
    maxRFM: { r: 0 },
    priority: 30,
  },
};

// ============================================
// RFM SEGMENT NAMES
// ============================================

/**
 * Human-readable RFM segment names based on score combinations
 * Format: RFM score pattern -> Segment name
 */
export const RFM_SEGMENT_NAMES: Record<string, string> = {
  // Champions (R: 4-5, F: 4-5, M: 4-5)
  "555": "Champions",
  "554": "Champions",
  "545": "Champions",
  "544": "Champions",
  "455": "Champions",
  "454": "Champions",
  "445": "Champions",
  "444": "Champions",

  // Loyal Customers (F: 4-5, varying R and M)
  "543": "Loyal Customers",
  "534": "Loyal Customers",
  "443": "Loyal Customers",
  "434": "Loyal Customers",
  "354": "Loyal Customers",
  "345": "Loyal Customers",
  "344": "Loyal Customers",

  // Potential Loyalists (R: 4-5, F: 2-3, M: 2-3)
  "532": "Potential Loyalists",
  "523": "Potential Loyalists",
  "522": "Potential Loyalists",
  "432": "Potential Loyalists",
  "423": "Potential Loyalists",
  "422": "Potential Loyalists",
  "533": "Potential Loyalists",
  "433": "Potential Loyalists",

  // New Customers (R: 4-5, F: 1, M: 1-2)
  "511": "New Customers",
  "512": "New Customers",
  "521": "New Customers",
  "411": "New Customers",
  "412": "New Customers",
  "421": "New Customers",

  // Promising (R: 3-4, F: 1-2, M: 1-2)
  "311": "Promising",
  "312": "Promising",
  "321": "Promising",
  "322": "Promising",
  "331": "Promising",
  "332": "Promising",

  // Need Attention (R: 2-3, F: 3-4, M: 3-4)
  "343": "Need Attention",
  "334": "Need Attention",
  "333": "Need Attention",
  "244": "Need Attention",
  "243": "Need Attention",
  "234": "Need Attention",
  "233": "Need Attention",

  // About to Sleep (R: 2-3, F: 1-2, M: 1-2)
  "211": "About to Sleep",
  "212": "About to Sleep",
  "221": "About to Sleep",
  "222": "About to Sleep",
  "231": "About to Sleep",

  // At Risk (R: 1-2, F: 3-5, M: 3-5)
  "155": "At Risk",
  "154": "At Risk",
  "145": "At Risk",
  "144": "At Risk",
  "143": "At Risk",
  "134": "At Risk",
  "133": "At Risk",
  "255": "At Risk",
  "254": "At Risk",
  "245": "At Risk",

  // Can't Lose Them (R: 0-1, F: 4-5, M: 4-5)
  "055": "Can't Lose Them",
  "054": "Can't Lose Them",
  "045": "Can't Lose Them",
  "044": "Can't Lose Them",

  // Hibernating (R: 1-2, F: 1-2, M: 1-2)
  "111": "Hibernating",
  "112": "Hibernating",
  "121": "Hibernating",
  "122": "Hibernating",
  "131": "Hibernating",
  "132": "Hibernating",

  // Lost (R: 0, any F, any M)
  "011": "Lost",
  "012": "Lost",
  "021": "Lost",
  "022": "Lost",
  "031": "Lost",
  "032": "Lost",
  "033": "Lost",
};

// ============================================
// AUTO-TAGGING RULES
// ============================================

export interface AutoTagRule {
  tag: string;
  description: string;
  conditions: {
    minLTV?: number;
    maxLTV?: number;
    minOrders?: number;
    maxOrders?: number;
    minDaysSincePurchase?: number;
    maxDaysSincePurchase?: number;
    minRecencyScore?: number;
    maxRecencyScore?: number;
    minFrequencyScore?: number;
    maxFrequencyScore?: number;
    minMonetaryScore?: number;
    maxMonetaryScore?: number;
    isSubscriber?: boolean;
  };
}

/**
 * Default auto-tagging rules based on customer behavior
 */
export const AUTO_TAG_RULES: AutoTagRule[] = [
  {
    tag: "vip",
    description: "VIP customers with $500+ lifetime value",
    conditions: { minLTV: 500 },
  },
  {
    tag: "high-spender",
    description: "High spenders with $250+ lifetime value",
    conditions: { minLTV: 250 },
  },
  {
    tag: "repeat",
    description: "Repeat buyers with 2+ orders",
    conditions: { minOrders: 2 },
  },
  {
    tag: "loyal",
    description: "Loyal customers with 5+ orders",
    conditions: { minOrders: 5 },
  },
  {
    tag: "new",
    description: "New customers (first order within 30 days)",
    conditions: { maxOrders: 1, maxDaysSincePurchase: 30 },
  },
  {
    tag: "first-time",
    description: "First-time buyers",
    conditions: { maxOrders: 1 },
  },
  {
    tag: "at-risk",
    description: "At risk of churning (60-120 days inactive)",
    conditions: {
      minDaysSincePurchase: 60,
      maxDaysSincePurchase: 120,
      minOrders: 1,
    },
  },
  {
    tag: "dormant",
    description: "Dormant customers (120-180 days inactive)",
    conditions: { minDaysSincePurchase: 120, maxDaysSincePurchase: 180 },
  },
  {
    tag: "churned",
    description: "Churned customers (180+ days inactive)",
    conditions: { minDaysSincePurchase: 180 },
  },
  {
    tag: "champion",
    description: "Champion customers (high RFM scores)",
    conditions: {
      minRecencyScore: 4,
      minFrequencyScore: 4,
      minMonetaryScore: 4,
    },
  },
  {
    tag: "subscriber",
    description: "Email subscribers",
    conditions: { isSubscriber: true },
  },
];

// ============================================
// CLV CALCULATION CONSTANTS
// ============================================

/**
 * CLV calculation parameters
 */
export const CLV_CONFIG = {
  // Average customer lifespan in months
  averageLifespanMonths: 24,

  // Discount rate for future value calculations
  discountRate: 0.1,

  // Minimum orders needed for reliable CLV estimate
  minOrdersForCLV: 2,

  // Weight for recency in CLV calculation (more recent = higher CLV)
  recencyWeight: 0.3,

  // Weight for frequency in CLV calculation
  frequencyWeight: 0.4,

  // Weight for monetary in CLV calculation
  monetaryWeight: 0.3,
};

// ============================================
// SEGMENT FILTER OPTIONS
// ============================================

export const SEGMENT_FILTER_OPTIONS = [
  { value: "all", label: "All Customers" },
  { value: "vip", label: "VIP" },
  { value: "champion", label: "Champions" },
  { value: "loyal", label: "Loyal" },
  { value: "potential", label: "Potential" },
  { value: "new", label: "New Customers" },
  { value: "at_risk", label: "At Risk" },
  { value: "dormant", label: "Dormant" },
  { value: "lost", label: "Lost" },
];

export const TAG_FILTER_OPTIONS = [
  {
    value: "vip",
    label: "VIP",
    color: "text-amber-600",
    bgColor: "bg-amber-100",
  },
  {
    value: "high-spender",
    label: "High Spender",
    color: "text-purple-600",
    bgColor: "bg-purple-100",
  },
  {
    value: "loyal",
    label: "Loyal",
    color: "text-blue-600",
    bgColor: "bg-blue-100",
  },
  {
    value: "repeat",
    label: "Repeat Buyer",
    color: "text-green-600",
    bgColor: "bg-green-100",
  },
  {
    value: "new",
    label: "New",
    color: "text-cyan-600",
    bgColor: "bg-cyan-100",
  },
  {
    value: "first-time",
    label: "First-Time",
    color: "text-teal-600",
    bgColor: "bg-teal-100",
  },
  {
    value: "at-risk",
    label: "At Risk",
    color: "text-orange-600",
    bgColor: "bg-orange-100",
  },
  {
    value: "dormant",
    label: "Dormant",
    color: "text-red-600",
    bgColor: "bg-red-100",
  },
  {
    value: "churned",
    label: "Churned",
    color: "text-gray-600",
    bgColor: "bg-gray-100",
  },
  {
    value: "champion",
    label: "Champion",
    color: "text-green-600",
    bgColor: "bg-green-100",
  },
  {
    value: "subscriber",
    label: "Subscriber",
    color: "text-indigo-600",
    bgColor: "bg-indigo-100",
  },
];
