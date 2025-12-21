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

export interface DiscountValidationResult {
  valid: boolean;
  error?: string;
  discount?: {
    type: "percentage" | "fixed";
    value: number;
    amount: number;
    code: string;
  };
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: discountCode, error } = await (supabase as any)
    .from("discount_codes")
    .select("*")
    .eq("code", upperCode)
    .eq("is_active", true)
    .single();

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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).from("discount_code_usage").insert({
    discount_code_id: discountCodeId,
    customer_id: customerId,
    order_id: orderId,
    discount_amount: discountAmount,
  });

  // Increment times_used counter
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await (supabase as any).rpc("increment_discount_usage", {
    code_id: discountCodeId,
  });
}

/**
 * Get discount code stats
 */
export async function getDiscountCodeStats(discountCodeId: string) {
  const supabase = createServerSupabaseClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
