/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const FIRST_PURCHASE_DISCOUNT_PERCENT = 10;
const FIRST_PURCHASE_DISCOUNT_CODE = "WELCOME10";

// GET /api/discounts/first-purchase - Check if user is eligible for first-purchase discount
export async function GET() {
  try {
    const { userId } = await auth();

    // If not logged in, we can still offer the discount
    // Just check if there's a session cookie indicating they've used it
    if (!userId) {
      return NextResponse.json({
        eligible: true,
        discountPercent: FIRST_PURCHASE_DISCOUNT_PERCENT,
        code: FIRST_PURCHASE_DISCOUNT_CODE,
        message: "Sign up to get 10% off your first purchase!",
      });
    }

    const supabase = createServerSupabaseClient();

    // Check if user has made any purchases
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id, first_purchase_discount_used")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      // New customer - eligible for discount
      return NextResponse.json({
        eligible: true,
        discountPercent: FIRST_PURCHASE_DISCOUNT_PERCENT,
        code: FIRST_PURCHASE_DISCOUNT_CODE,
        isNewCustomer: true,
      });
    }

    // Check if they've already used the first-purchase discount
    if (customer.first_purchase_discount_used) {
      return NextResponse.json({
        eligible: false,
        reason: "First-purchase discount already used",
      });
    }

    // Check if they have any completed orders
    const { count: orderCount } = await (supabase as any)
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customer.id)
      .eq("status", "completed");

    if (orderCount && orderCount > 0) {
      // Already made a purchase - not eligible
      return NextResponse.json({
        eligible: false,
        reason: "Not a first-time buyer",
      });
    }

    // Eligible for first-purchase discount
    return NextResponse.json({
      eligible: true,
      discountPercent: FIRST_PURCHASE_DISCOUNT_PERCENT,
      code: FIRST_PURCHASE_DISCOUNT_CODE,
      autoApply: true,
    });
  } catch (error) {
    console.error("Error checking first-purchase eligibility:", error);
    return NextResponse.json(
      { error: "Failed to check eligibility" },
      { status: 500 }
    );
  }
}

// POST /api/discounts/first-purchase - Mark discount as used
export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Update customer record to mark discount as used
    const { error } = await (supabase as any)
      .from("customers")
      .update({ first_purchase_discount_used: true })
      .eq("clerk_id", userId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error marking discount as used:", error);
    return NextResponse.json(
      { error: "Failed to mark discount as used" },
      { status: 500 }
    );
  }
}
