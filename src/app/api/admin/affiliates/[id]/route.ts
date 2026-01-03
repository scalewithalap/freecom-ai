import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/affiliates/[id] - Get single affiliate with details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = createServerSupabaseClient();

  const { data: affiliate, error } = await (supabase as any)
    .from("affiliates")
    .select(
      `
      *,
      affiliate_coupons (
        id,
        discount_code_id,
        custom_commission_rate
      )
    `
    )
    .eq("id", id)
    .single();

  if (error || !affiliate) {
    return NextResponse.json({ error: "Affiliate not found" }, { status: 404 });
  }

  // Get recent commissions

  const { data: recentCommissions } = await (supabase as any)
    .from("affiliate_commissions")
    .select("*")
    .eq("affiliate_id", id)
    .order("created_at", { ascending: false })
    .limit(10);

  // Get recent referrals

  const { data: recentReferrals } = await (supabase as any)
    .from("affiliate_referrals")
    .select("*")
    .eq("affiliate_id", id)
    .order("created_at", { ascending: false })
    .limit(10);

  return NextResponse.json({
    affiliate,
    recentCommissions: recentCommissions || [],
    recentReferrals: recentReferrals || [],
  });
}

// PATCH /api/admin/affiliates/[id] - Update affiliate
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await request.json();
    const {
      status,
      commission_rate,
      payout_email,
      payout_method,
      min_payout_threshold,
    } = body;

    const supabase = createServerSupabaseClient();

    // Build update object with only provided fields

    const updateData: any = {};

    if (status !== undefined) {
      updateData.status = status;
      if (status === "approved") {
        updateData.approved_at = new Date().toISOString();
        updateData.approved_by = adminContext.userId;
      }
    }
    if (commission_rate !== undefined)
      updateData.commission_rate = commission_rate;
    if (payout_email !== undefined) updateData.payout_email = payout_email;
    if (payout_method !== undefined) updateData.payout_method = payout_method;
    if (min_payout_threshold !== undefined)
      updateData.min_payout_threshold = min_payout_threshold;

    const { data: affiliate, error } = await (supabase as any)
      .from("affiliates")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating affiliate:", error);
      return NextResponse.json(
        { error: "Failed to update affiliate" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_affiliate",
      targetType: "affiliate",
      targetId: id,
      newValue: updateData,
    });

    return NextResponse.json({ affiliate });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// DELETE /api/admin/affiliates/[id] - Delete affiliate
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = createServerSupabaseClient();

  const { error } = await (supabase as any)
    .from("affiliates")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting affiliate:", error);
    return NextResponse.json(
      { error: "Failed to delete affiliate" },
      { status: 500 }
    );
  }

  // Log audit action
  await logAdminAction({
    adminEmail: adminContext.email,
    adminId: adminContext.userId,
    action: "delete_affiliate",
    targetType: "affiliate",
    targetId: id,
  });

  return NextResponse.json({ success: true });
}
