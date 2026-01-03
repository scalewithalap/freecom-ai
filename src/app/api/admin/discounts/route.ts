import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/discounts - Get all discount codes
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data: discounts, error } = await (supabase as any)
      .from("discount_codes")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Get usage stats for each discount from discount_code_usage table
    const discountsWithStats = await Promise.all(
      (discounts || []).map(
        async (discount: { id: string; code: string; times_used: number }) => {
          // Query discount_code_usage table for actual usage data

          const { data: usageData } = await (supabase as any)
            .from("discount_code_usage")
            .select("discount_amount")
            .eq("discount_code_id", discount.id);

          const usageCount = (usageData || []).length;
          const totalSavings = (usageData || []).reduce(
            (sum: number, u: { discount_amount: number | string | null }) =>
              sum + (parseFloat(String(u.discount_amount || 0)) || 0),
            0
          );

          // Use discount_code_usage count, or fall back to times_used field from the table
          return {
            ...discount,
            times_used: usageCount > 0 ? usageCount : discount.times_used || 0,
            total_savings: totalSavings,
          };
        }
      )
    );

    return NextResponse.json({
      discounts: discountsWithStats,
      total: discountsWithStats.length,
    });
  } catch (error) {
    console.error("Error fetching discounts:", error);
    return NextResponse.json(
      { error: "Failed to fetch discounts" },
      { status: 500 }
    );
  }
}

// POST /api/admin/discounts - Create a new discount code
export async function POST(req: Request) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const {
      code,
      description,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      usage_limit,
      usage_per_customer,
      starts_at,
      expires_at,
      first_purchase_only,
      specific_products,
      excluded_products,
      is_active,
    } = body;

    if (!code || !discount_type || discount_value === undefined) {
      return NextResponse.json(
        { error: "Code, discount type, and value are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if code already exists

    const { data: existing } = await (supabase as any)
      .from("discount_codes")
      .select("id")
      .eq("code", code.toUpperCase())
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "A discount code with this code already exists" },
        { status: 400 }
      );
    }

    // Insert new discount code

    const { data: discount, error } = await (supabase as any)
      .from("discount_codes")
      .insert({
        code: code.toUpperCase(),
        description,
        discount_type,
        discount_value: parseFloat(discount_value),
        min_order_amount: parseFloat(min_order_amount || 0),
        max_discount_amount: max_discount_amount
          ? parseFloat(max_discount_amount)
          : null,
        usage_limit: usage_limit ? parseInt(usage_limit) : null,
        usage_per_customer: parseInt(usage_per_customer || 1),
        starts_at: starts_at || new Date().toISOString(),
        expires_at: expires_at || null,
        first_purchase_only: first_purchase_only || false,
        specific_products: specific_products || null,
        excluded_products: excluded_products || null,
        is_active: is_active !== false,
        created_by: adminContext.userId,
      })
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_discount",
      targetType: "discount_code",
      targetId: discount.id,
      newValue: { code: discount.code, discount_type, discount_value },
    });

    return NextResponse.json({ discount }, { status: 201 });
  } catch (error) {
    console.error("Error creating discount:", error);
    return NextResponse.json(
      { error: "Failed to create discount code" },
      { status: 500 }
    );
  }
}
