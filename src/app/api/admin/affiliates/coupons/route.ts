import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/affiliates/coupons - List all affiliate-linked coupons
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createServerSupabaseClient();

  const { data: affiliateCoupons, error } = await (supabase as any)
    .from("affiliate_coupons")
    .select(
      `
      *,
      affiliates (id, name, email, referral_code),
      discount_codes (id, code, discount_type, discount_value, is_active)
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Error fetching affiliate coupons:", error);
    return NextResponse.json(
      { error: "Failed to fetch coupons" },
      { status: 500 }
    );
  }

  return NextResponse.json({ affiliateCoupons });
}

// POST /api/admin/affiliates/coupons - Link discount code to affiliate
export async function POST(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { affiliate_id, discount_code_id, custom_commission_rate } = body;

    if (!affiliate_id || !discount_code_id) {
      return NextResponse.json(
        { error: "Missing required fields: affiliate_id, discount_code_id" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if discount code is already linked

    const { data: existing } = await (supabase as any)
      .from("affiliate_coupons")
      .select("id")
      .eq("discount_code_id", discount_code_id)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: "This discount code is already linked to an affiliate" },
        { status: 400 }
      );
    }

    // Create link

    const { data: affiliateCoupon, error } = await (supabase as any)
      .from("affiliate_coupons")
      .insert({
        affiliate_id,
        discount_code_id,
        custom_commission_rate: custom_commission_rate || null,
      })
      .select(
        `
        *,
        affiliates (id, name, email, referral_code),
        discount_codes (id, code, discount_type, discount_value)
      `
      )
      .single();

    if (error) {
      console.error("Error linking coupon:", error);
      return NextResponse.json(
        { error: "Failed to link coupon" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "link_affiliate_coupon",
      targetType: "affiliate_coupon",
      targetId: affiliateCoupon.id,
      newValue: { affiliate_id, discount_code_id },
    });

    return NextResponse.json({ affiliateCoupon }, { status: 201 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// DELETE /api/admin/affiliates/coupons - Unlink discount code from affiliate
export async function DELETE(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const discount_code_id = searchParams.get("discount_code_id");

    if (!id && !discount_code_id) {
      return NextResponse.json(
        { error: "Missing required parameter: id or discount_code_id" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    let query = (supabase as any).from("affiliate_coupons").delete();

    if (id) {
      query = query.eq("id", id);
    } else if (discount_code_id) {
      query = query.eq("discount_code_id", discount_code_id);
    }

    const { error } = await query;

    if (error) {
      console.error("Error unlinking coupon:", error);
      return NextResponse.json(
        { error: "Failed to unlink coupon" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "unlink_affiliate_coupon",
      targetType: "affiliate_coupon",
      targetId: id || discount_code_id || "",
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
