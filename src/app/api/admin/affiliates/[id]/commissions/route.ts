import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/affiliates/[id]/commissions - List commissions for affiliate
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
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const offset = (page - 1) * limit;

  const supabase = createServerSupabaseClient();

  let query = (supabase as any)
    .from("affiliate_commissions")
    .select("*, orders(order_id, total, status, created_at)", {
      count: "exact",
    })
    .eq("affiliate_id", id)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (status) {
    query = query.eq("status", status);
  }

  const { data: commissions, error, count } = await query;

  if (error) {
    console.error("Error fetching commissions:", error);
    return NextResponse.json(
      { error: "Failed to fetch commissions" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    commissions,
    pagination: {
      page,
      limit,
      total: count || 0,
      totalPages: Math.ceil((count || 0) / limit),
    },
  });
}

// PATCH /api/admin/affiliates/[id]/commissions - Bulk update commission status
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
    const { commission_ids, action } = body; // action: 'approve' | 'reverse'

    if (!commission_ids || !Array.isArray(commission_ids) || !action) {
      return NextResponse.json(
        { error: "Missing required fields: commission_ids (array), action" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    if (action === "approve") {
      // Approve pending commissions

      const { error } = await (supabase as any)
        .from("affiliate_commissions")
        .update({
          status: "approved",
          approved_at: new Date().toISOString(),
        })
        .eq("affiliate_id", id)
        .in("id", commission_ids)
        .eq("status", "pending");

      if (error) {
        console.error("Error approving commissions:", error);
        return NextResponse.json(
          { error: "Failed to approve commissions" },
          { status: 500 }
        );
      }

      // Update affiliate pending_balance

      const { data: approvedCommissions } = await (supabase as any)
        .from("affiliate_commissions")
        .select("commission_amount")
        .eq("affiliate_id", id)
        .in("id", commission_ids);

      if (approvedCommissions && approvedCommissions.length > 0) {
        const totalAmount = approvedCommissions.reduce(
          (sum: number, c: { commission_amount: string }) =>
            sum + parseFloat(c.commission_amount),
          0
        );

        const { data: affiliate } = await (supabase as any)
          .from("affiliates")
          .select("pending_balance")
          .eq("id", id)
          .single();

        if (affiliate) {
          await (supabase as any)
            .from("affiliates")
            .update({
              pending_balance:
                parseFloat(affiliate.pending_balance || 0) + totalAmount,
            })
            .eq("id", id);
        }
      }

      // Log audit action
      await logAdminAction({
        adminEmail: adminContext.email,
        adminId: adminContext.userId,
        action: "approve_affiliate_commissions",
        targetType: "affiliate_commission",
        targetId: id,
        newValue: { commission_ids, count: commission_ids.length },
      });

      return NextResponse.json({ success: true, action: "approved" });
    }

    if (action === "reverse") {
      const { reason } = body;

      // Reverse commissions

      const { data: commissionsToReverse } = await (supabase as any)
        .from("affiliate_commissions")
        .select("commission_amount, status")
        .eq("affiliate_id", id)
        .in("id", commission_ids)
        .in("status", ["pending", "approved"]);

      const { error } = await (supabase as any)
        .from("affiliate_commissions")
        .update({
          status: "reversed",
          reversed_at: new Date().toISOString(),
          reversal_reason: reason || "Admin reversed",
        })
        .eq("affiliate_id", id)
        .in("id", commission_ids);

      if (error) {
        console.error("Error reversing commissions:", error);
        return NextResponse.json(
          { error: "Failed to reverse commissions" },
          { status: 500 }
        );
      }

      // Update affiliate balances based on what was reversed
      if (commissionsToReverse && commissionsToReverse.length > 0) {
        const approvedAmount = commissionsToReverse
          .filter((c: { status: string }) => c.status === "approved")
          .reduce(
            (sum: number, c: { commission_amount: string }) =>
              sum + parseFloat(c.commission_amount),
            0
          );

        if (approvedAmount > 0) {
          const { data: affiliate } = await (supabase as any)
            .from("affiliates")
            .select("pending_balance")
            .eq("id", id)
            .single();

          if (affiliate) {
            await (supabase as any)
              .from("affiliates")
              .update({
                pending_balance: Math.max(
                  0,
                  parseFloat(affiliate.pending_balance || 0) - approvedAmount
                ),
              })
              .eq("id", id);
          }
        }
      }

      // Log audit action
      await logAdminAction({
        adminEmail: adminContext.email,
        adminId: adminContext.userId,
        action: "reverse_affiliate_commissions",
        targetType: "affiliate_commission",
        targetId: id,
        newValue: { commission_ids, reason },
      });

      return NextResponse.json({ success: true, action: "reversed" });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
