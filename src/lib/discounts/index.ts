import { createServerSupabaseClient } from "@/lib/supabase/server";

export interface DiscountCode {
  id: string;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  usage_limit: number | null;
  usage_per_customer: number;
  times_used: number;
  starts_at: string;
  expires_at: string | null;
  first_purchase_only: boolean;
  specific_products: string[] | null;
  excluded_products: string[] | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface SegmentDiscount {
  id: string;
  segment_tier: string | null;
  segment_definition_id: string | null;
  name: string;
  description: string | null;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  max_uses_per_customer: number | null;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  auto_apply: boolean;
  stackable: boolean;
  times_used: number;
}

export interface DiscountValidationResult {
  valid: boolean;
  error?: string;
  discount?: {
    type: "percentage" | "fixed";
    value: number;
    amount: number;
    code: string;
    isSegmentDiscount?: boolean;
  };
  segmentDiscount?: {
    type: "percentage" | "fixed";
    value: number;
    amount: number;
    name: string;
  } | null;
}

interface CartItem {
  id: string;
  price: number;
  quantity: number;
}

/**
 * Validate a discount code for a given order
 */
export async function validateDiscountCode(
  code: string,
  subtotal: number,
  customerId?: string,
  cartItems?: CartItem[]
): Promise<DiscountValidationResult> {
  const supabase = createServerSupabaseClient();
  const upperCode = code.toUpperCase().trim();

  // Fetch discount code

  const { data: discountCode, error } = await (supabase as any)
    .from("discount_codes")
    .select("*")
    .eq("code", upperCode)
    .eq("is_active", true)
    .single();

  // If not found in discount_codes, check review_rewards for USR- codes
  if ((error || !discountCode) && upperCode.startsWith("USR-")) {
    const { data: reviewReward, error: rewardError } = await (supabase as any)
      .from("review_rewards")
      .select("*")
      .eq("discount_code", upperCode)
      .eq("is_used", false)
      .single();

    if (!rewardError && reviewReward) {
      const now = new Date();

      // Check if reward has expired
      if (reviewReward.expires_at && new Date(reviewReward.expires_at) < now) {
        return { valid: false, error: "This discount code has expired" };
      }

      // Calculate discount amount (percentage based)
      const discountPercent = reviewReward.discount_percent || 10;
      const discountAmount = (subtotal * discountPercent) / 100;

      return {
        valid: true,
        discount: {
          type: "percentage" as const,
          value: discountPercent,
          amount: discountAmount,
          code: upperCode,
        },
      };
    }
  }

  if (error || !discountCode) {
    return { valid: false, error: "Invalid discount code" };
  }

  const dc = discountCode as DiscountCode;
  const now = new Date();

  // Check if code has started
  if (dc.starts_at && new Date(dc.starts_at) > now) {
    return { valid: false, error: "This discount code is not yet active" };
  }

  // Check if code has expired
  if (dc.expires_at && new Date(dc.expires_at) < now) {
    return { valid: false, error: "This discount code has expired" };
  }

  // Check usage limit
  if (dc.usage_limit !== null && dc.times_used >= dc.usage_limit) {
    return {
      valid: false,
      error: "This discount code has reached its usage limit",
    };
  }

  // Check minimum order amount
  if (subtotal < dc.min_order_amount) {
    return {
      valid: false,
      error: `Minimum order amount of $${dc.min_order_amount.toFixed(2)} required`,
    };
  }

  // Check customer-specific restrictions
  if (customerId) {
    // Check usage per customer
    if (dc.usage_per_customer) {
      const { count } = await (supabase as any)
        .from("discount_code_usage")
        .select("*", { count: "exact", head: true })
        .eq("discount_code_id", dc.id)
        .eq("customer_id", customerId);

      if (count !== null && count >= dc.usage_per_customer) {
        return {
          valid: false,
          error: "You have already used this discount code",
        };
      }
    }

    // Check first purchase only
    if (dc.first_purchase_only) {
      const { count } = await (supabase as any)
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("customer_id", customerId)
        .eq("status", "completed");

      if (count !== null && count > 0) {
        return {
          valid: false,
          error: "This discount code is only valid for first-time customers",
        };
      }
    }
  }

  // Check product restrictions
  if (cartItems && dc.specific_products && dc.specific_products.length > 0) {
    const validProducts = cartItems.filter((item) =>
      dc.specific_products!.includes(item.id)
    );
    if (validProducts.length === 0) {
      return {
        valid: false,
        error: "This discount code is not valid for items in your cart",
      };
    }
  }

  // Calculate discount amount
  let discountAmount = 0;

  switch (dc.discount_type) {
    case "percentage":
      discountAmount = (subtotal * dc.discount_value) / 100;
      // Apply max discount cap
      if (dc.max_discount_amount && discountAmount > dc.max_discount_amount) {
        discountAmount = dc.max_discount_amount;
      }
      break;
    case "fixed":
      discountAmount = Math.min(dc.discount_value, subtotal);
      break;
  }

  return {
    valid: true,
    discount: {
      type: dc.discount_type,
      value: dc.discount_value,
      amount: discountAmount,
      code: dc.code,
    },
  };
}

/**
 * Record discount code usage
 */
export async function recordDiscountUsage(
  discountCodeId: string,
  customerId: string | null,
  orderId: string,
  discountAmount: number
): Promise<void> {
  const supabase = createServerSupabaseClient();

  // Insert usage record

  await (supabase as any).from("discount_code_usage").insert({
    discount_code_id: discountCodeId,
    customer_id: customerId,
    order_id: orderId,
    discount_amount: discountAmount,
  });

  // Increment times_used counter

  await (supabase as any).rpc("increment_discount_usage", {
    code_id: discountCodeId,
  });
}

/**
 * Get discount code stats
 */
export async function getDiscountCodeStats(discountCodeId: string) {
  const supabase = createServerSupabaseClient();

  const { data, error } = await (supabase as any)
    .from("discount_code_usage")
    .select("discount_amount")
    .eq("discount_code_id", discountCodeId);

  if (error || !data) {
    return { totalUsage: 0, totalSavings: 0 };
  }

  const totalSavings = data.reduce(
    (sum: number, u: { discount_amount: number }) => sum + u.discount_amount,
    0
  );

  return {
    totalUsage: data.length,
    totalSavings,
  };
}

/**
 * Get segment-based discount for a customer
 * Returns the best applicable auto-apply discount based on customer segment
 */
export async function getSegmentDiscountForCustomer(
  customerId: string,
  subtotal: number
): Promise<{
  discount: SegmentDiscount | null;
  amount: number;
}> {
  const supabase = createServerSupabaseClient();

  // Get customer's segment tier

  const { data: segment } = await (supabase as any)
    .from("customer_segments")
    .select("segment_tier, tags")
    .eq("user_id", customerId)
    .single();

  if (!segment || !segment.segment_tier) {
    return { discount: null, amount: 0 };
  }

  const now = new Date();

  // Get active segment discounts for this tier

  const { data: discounts } = await (supabase as any)
    .from("segment_discounts")
    .select("*")
    .eq("segment_tier", segment.segment_tier)
    .eq("is_active", true)
    .eq("auto_apply", true)
    .lte("starts_at", now.toISOString())
    .or(`expires_at.is.null,expires_at.gte.${now.toISOString()}`);

  if (!discounts || discounts.length === 0) {
    return { discount: null, amount: 0 };
  }

  // Find the best applicable discount
  let bestDiscount: SegmentDiscount | null = null;
  let bestAmount = 0;

  for (const discount of discounts as SegmentDiscount[]) {
    // Check minimum order amount
    if (subtotal < discount.min_order_amount) {
      continue;
    }

    // Check usage limit per customer
    if (discount.max_uses_per_customer !== null) {
      const { count } = await (supabase as any)
        .from("segment_discount_usage")
        .select("*", { count: "exact", head: true })
        .eq("segment_discount_id", discount.id)
        .eq("customer_id", customerId);

      if (count !== null && count >= discount.max_uses_per_customer) {
        continue;
      }
    }

    // Calculate discount amount
    let amount = 0;
    if (discount.discount_type === "percentage") {
      amount = (subtotal * discount.discount_value) / 100;
      if (
        discount.max_discount_amount &&
        amount > discount.max_discount_amount
      ) {
        amount = discount.max_discount_amount;
      }
    } else {
      amount = Math.min(discount.discount_value, subtotal);
    }

    // Keep the best discount
    if (amount > bestAmount) {
      bestAmount = amount;
      bestDiscount = discount;
    }
  }

  return { discount: bestDiscount, amount: bestAmount };
}

/**
 * Record segment discount usage
 */
export async function recordSegmentDiscountUsage(
  segmentDiscountId: string,
  customerId: string,
  orderId: string,
  discountAmount: number
): Promise<void> {
  const supabase = createServerSupabaseClient();

  // Insert usage record

  await (supabase as any).from("segment_discount_usage").insert({
    segment_discount_id: segmentDiscountId,
    customer_id: customerId,
    order_id: orderId,
    discount_amount: discountAmount,
  });

  // Get current values and increment

  const { data: existingDiscount } = await (supabase as any)
    .from("segment_discounts")
    .select("times_used, total_discount_given")
    .eq("id", segmentDiscountId)
    .single();

  if (existingDiscount) {
    await (supabase as any)
      .from("segment_discounts")
      .update({
        times_used: (existingDiscount.times_used || 0) + 1,
        total_discount_given:
          (parseFloat(existingDiscount.total_discount_given) || 0) +
          discountAmount,
      })
      .eq("id", segmentDiscountId);
  }
}

/**
 * Mark a review reward as used
 */
export async function recordReviewRewardUsage(
  discountCode: string,
  orderId: string
): Promise<void> {
  const supabase = createServerSupabaseClient();
  const upperCode = discountCode.toUpperCase().trim();

  // Only process USR- codes
  if (!upperCode.startsWith("USR-")) return;

  await (supabase as any)
    .from("review_rewards")
    .update({
      is_used: true,
      used_at: new Date().toISOString(),
      used_order_id: orderId,
    })
    .eq("discount_code", upperCode);
}
