import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/customers/segments/discounts - List segment discounts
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
      .from("segment_discounts")
      .select(
        `
        *,
        segment_definitions (
          id,
          name,
          color
        )
      `
      )
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching segment discounts:", error);
      return NextResponse.json(
        { error: "Failed to fetch discounts" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      discounts: discounts || [],
    });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// POST /api/admin/customers/segments/discounts - Create segment discount
export async function POST(req: NextRequest) {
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
      name,
      description,
      segment_tier,
      segment_definition_id,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      max_uses_per_customer,
      starts_at,
      expires_at,
      auto_apply,
      stackable,
    } = body;

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 });
    }

    if (!segment_tier && !segment_definition_id) {
      return NextResponse.json(
        { error: "Either segment tier or definition is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: discount, error } = await (supabase as any)
      .from("segment_discounts")
      .insert({
        name,
        description,
        segment_tier,
        segment_definition_id,
        discount_type: discount_type || "percentage",
        discount_value: discount_value || 0,
        min_order_amount: min_order_amount || 0,
        max_discount_amount,
        max_uses_per_customer,
        starts_at: starts_at || new Date().toISOString(),
        expires_at,
        auto_apply: auto_apply ?? true,
        stackable: stackable ?? false,
        is_active: true,
        created_by: adminContext.userId,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating segment discount:", error);
      return NextResponse.json(
        { error: "Failed to create discount" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_segment_discount",
      targetType: "segment_discount",
      targetId: discount.id,
      newValue: { name, segment_tier, discount_type, discount_value },
    });

    return NextResponse.json({ discount });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// PUT /api/admin/customers/segments/discounts - Update segment discount
export async function PUT(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Discount ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: discount, error } = await (supabase as any)
      .from("segment_discounts")
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating segment discount:", error);
      return NextResponse.json(
        { error: "Failed to update discount" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_segment_discount",
      targetType: "segment_discount",
      targetId: id,
      newValue: updateData,
    });

    return NextResponse.json({ discount });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

// DELETE /api/admin/customers/segments/discounts - Delete segment discount
export async function DELETE(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Discount ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("segment_discounts")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting segment discount:", error);
      return NextResponse.json(
        { error: "Failed to delete discount" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_segment_discount",
      targetType: "segment_discount",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
