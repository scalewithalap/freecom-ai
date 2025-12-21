import { NextRequest, NextResponse } from "next/server";
import { validateDiscountCode } from "@/lib/discounts";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/discounts/validate - Validate a discount code at checkout
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { code, subtotal, cartItems } = body;

    if (!code) {
      return NextResponse.json(
        { error: "Discount code is required" },
        { status: 400 }
      );
    }

    if (subtotal === undefined || subtotal < 0) {
      return NextResponse.json(
        { error: "Valid subtotal is required" },
        { status: 400 }
      );
    }

    // Get customer ID if logged in
    let customerId: string | undefined;
    const { userId } = await auth();

    if (userId) {
      const supabase = createServerSupabaseClient();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: customer } = await (supabase as any)
        .from("customers")
        .select("id")
        .eq("clerk_id", userId)
        .single();

      if (customer) {
        customerId = customer.id;
      }
    }

    // Validate the discount code
    const result = await validateDiscountCode(
      code,
      parseFloat(subtotal),
      customerId,
      cartItems
    );

    if (!result.valid) {
      return NextResponse.json(
        { valid: false, error: result.error },
        { status: 200 }
      );
    }

    return NextResponse.json({
      valid: true,
      discount: result.discount,
    });
  } catch (error) {
    console.error("Error validating discount:", error);
    return NextResponse.json(
      { error: "Failed to validate discount code" },
      { status: 500 }
    );
  }
}
