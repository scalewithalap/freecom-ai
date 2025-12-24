import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { validateLimit, validatePage, calculateOffset } from "@/lib/validation";

// GET /api/admin/orders - List all orders
export async function GET(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const limit = validateLimit(searchParams.get("limit"), 50, 200);
    const page = validatePage(searchParams.get("page"));
    const offset = calculateOffset(page, limit);

    let query = supabase
      .from("orders")
      .select("*, order_items(*)", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq("status", status);
    }

    const { data: orders, count, error } = await query;

    if (error) throw error;

    return NextResponse.json({
      orders,
      pagination: {
        total: count,
        page,
        limit,
        pages: Math.ceil((count || 0) / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 }
    );
  }
}
