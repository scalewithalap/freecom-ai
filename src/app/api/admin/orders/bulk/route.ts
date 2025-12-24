import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// PUT /api/admin/orders/bulk - Bulk update order statuses
export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { orderIds, status } = body;

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      return NextResponse.json(
        { error: "Order IDs required" },
        { status: 400 }
      );
    }

    if (!status || !["pending", "completed", "refunded"].includes(status)) {
      return NextResponse.json(
        { error: "Valid status required (pending, completed, refunded)" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Update all orders
    const { data, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("orders")
      .update({
        status,
        updated_at: new Date().toISOString(),
      })
      .in("id", orderIds)
      .select("id");

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      count: data?.length || 0,
    });
  } catch (error) {
    console.error("Error bulk updating orders:", error);
    return NextResponse.json(
      { error: "Failed to update orders" },
      { status: 500 }
    );
  }
}
