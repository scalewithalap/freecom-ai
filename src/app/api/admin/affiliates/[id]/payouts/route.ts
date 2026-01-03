import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/affiliates/[id]/payouts - List payouts for affiliate
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  const supabase = createServerSupabaseClient();

  const {
    data: payouts,
    error,
    count,
  } = await (supabase as any)
    .from("affiliate_payouts")
    .select("*", { count: "exact" })
    .eq("affiliate_id", id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error("Error fetching payouts:", error);
    return NextResponse.json(
      { error: "Failed to fetch payouts" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    payouts,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  });
}

// POST /api/admin/affiliates/[id]/payouts - Create payout record
export async function POST(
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
    const { amount, method, payout_email, reference, notes, status } = body;

    if (!amount) {
      return NextResponse.json(
        { error: "Amount is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get affiliate to verify and check balance

    const { data: affiliate, error: affiliateError } = await (supabase as any)
      .from("affiliates")
      .select("*")
      .eq("id", id)
      .single();

    if (affiliateError || !affiliate) {
      return NextResponse.json(
        { error: "Affiliate not found" },
        { status: 404 }
      );
    }

    const payoutAmount = parseFloat(amount);
    const pendingBalance = parseFloat(affiliate.pending_balance || 0);

    if (payoutAmount > pendingBalance) {
      return NextResponse.json(
        {
          error: `Insufficient balance. Available: $${pendingBalance.toFixed(2)}`,
        },
        { status: 400 }
      );
    }

    // Create payout record

    const { data: payout, error: payoutError } = await (supabase as any)
      .from("affiliate_payouts")
      .insert({
        affiliate_id: id,
        amount: payoutAmount,
        method: method || affiliate.payout_method,
        payout_email: payout_email || affiliate.payout_email,
        reference,
        notes,
        status: status || "completed",
        processed_by: adminContext.userId,
        processed_at: status === "completed" ? new Date().toISOString() : null,
      })
      .select()
      .single();

    if (payoutError) {
      console.error("Error creating payout:", payoutError);
      return NextResponse.json(
        { error: "Failed to create payout" },
        { status: 500 }
      );
    }

    // If payout is completed, update affiliate balances and commission statuses
    if (status === "completed" || !status) {
      // Update affiliate balances

      await (supabase as any)
        .from("affiliates")
        .update({
          pending_balance: Math.max(0, pendingBalance - payoutAmount),
          paid_out: parseFloat(affiliate.paid_out || 0) + payoutAmount,
        })
        .eq("id", id);

      // Mark approved commissions as paid (up to payout amount)

      const { data: approvedCommissions } = await (supabase as any)
        .from("affiliate_commissions")
        .select("id, commission_amount")
        .eq("affiliate_id", id)
        .eq("status", "approved")
        .order("created_at", { ascending: true });

      if (approvedCommissions) {
        let remainingAmount = payoutAmount;
        const commissionIdsToMark: string[] = [];

        for (const commission of approvedCommissions) {
          if (remainingAmount >= parseFloat(commission.commission_amount)) {
            commissionIdsToMark.push(commission.id);
            remainingAmount -= parseFloat(commission.commission_amount);
          } else {
            break;
          }
        }

        if (commissionIdsToMark.length > 0) {
          await (supabase as any)
            .from("affiliate_commissions")
            .update({
              status: "paid",
              paid_at: new Date().toISOString(),
            })
            .in("id", commissionIdsToMark);
        }
      }
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_affiliate_payout",
      targetType: "affiliate_payout",
      targetId: payout.id,
      newValue: { affiliate_id: id, amount: payoutAmount, method },
    });

    return NextResponse.json({ payout }, { status: 201 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

// PATCH /api/admin/affiliates/[id]/payouts - Update payout status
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
    const { payout_id, status, reference, notes } = body;

    if (!payout_id || !status) {
      return NextResponse.json(
        { error: "Missing required fields: payout_id, status" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const updateData: any = {
      status,
    };

    if (reference) updateData.reference = reference;
    if (notes) updateData.notes = notes;

    if (status === "completed" || status === "failed") {
      updateData.processed_at = new Date().toISOString();
      updateData.processed_by = adminContext.userId;
    }

    const { data: payout, error } = await (supabase as any)
      .from("affiliate_payouts")
      .update(updateData)
      .eq("id", payout_id)
      .eq("affiliate_id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating payout:", error);
      return NextResponse.json(
        { error: "Failed to update payout" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_affiliate_payout",
      targetType: "affiliate_payout",
      targetId: payout_id,
      newValue: { status, reference },
    });

    return NextResponse.json({ payout });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
