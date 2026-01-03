import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

interface PageParams {
  params: Promise<{ id: string }>;
}

// GET /api/admin/discounts/[id] - Get single discount code
export async function GET(req: Request, { params }: PageParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    const supabase = createServerSupabaseClient();

    const { data: discount, error } = await (supabase as any)
      .from("discount_codes")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !discount) {
      return NextResponse.json(
        { error: "Discount code not found" },
        { status: 404 }
      );
    }

    // Get usage history

    const { data: usageHistory } = await (supabase as any)
      .from("discount_code_usage")
      .select(
        `
        id,
        discount_amount,
        used_at,
        customer_id,
        order_id
      `
      )
      .eq("discount_code_id", id)
      .order("used_at", { ascending: false })
      .limit(50);

    // Calculate stats
    const totalSavings = (usageHistory || []).reduce(
      (sum: number, u: { discount_amount: number }) =>
        sum + (parseFloat(String(u.discount_amount)) || 0),
      0
    );

    return NextResponse.json({
      discount,
      usageHistory: usageHistory || [],
      stats: {
        totalUsage: usageHistory?.length || 0,
        totalSavings,
      },
    });
  } catch (error) {
    console.error("Error fetching discount:", error);
    return NextResponse.json(
      { error: "Failed to fetch discount code" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/discounts/[id] - Update discount code
export async function PUT(req: Request, { params }: PageParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const supabase = createServerSupabaseClient();

    // Build update object with only provided fields
    const updateData: Record<string, unknown> = {};
    const allowedFields = [
      "code",
      "description",
      "discount_type",
      "discount_value",
      "min_order_amount",
      "max_discount_amount",
      "usage_limit",
      "usage_per_customer",
      "starts_at",
      "expires_at",
      "first_purchase_only",
      "specific_products",
      "excluded_products",
      "is_active",
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        if (field === "code") {
          updateData[field] = body[field].toUpperCase();
        } else if (
          [
            "discount_value",
            "min_order_amount",
            "max_discount_amount",
          ].includes(field)
        ) {
          updateData[field] =
            body[field] !== null ? parseFloat(body[field]) : null;
        } else if (["usage_limit", "usage_per_customer"].includes(field)) {
          updateData[field] =
            body[field] !== null ? parseInt(body[field]) : null;
        } else {
          updateData[field] = body[field];
        }
      }
    }

    const { data: discount, error } = await (supabase as any)
      .from("discount_codes")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_discount",
      targetType: "discount_code",
      targetId: id,
      newValue: updateData,
    });

    return NextResponse.json({ discount });
  } catch (error) {
    console.error("Error updating discount:", error);
    return NextResponse.json(
      { error: "Failed to update discount code" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/discounts/[id] - Delete discount code
export async function DELETE(req: Request, { params }: PageParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  const { id } = await params;

  try {
    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("discount_codes")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_discount",
      targetType: "discount_code",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting discount:", error);
    return NextResponse.json(
      { error: "Failed to delete discount code" },
      { status: 500 }
    );
  }
}
