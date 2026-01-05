import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// POST /api/admin/faqs/categories/reorder - Reorder FAQ categories
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { items } = body;

    // Validate input
    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Items array is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Update each category's display_order
    const updates = items.map((item: { id: string; display_order: number }) =>
      (supabase as any)
        .from("faq_categories")
        .update({ display_order: item.display_order })
        .eq("id", item.id)
    );

    await Promise.all(updates);

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "reorder_faq_categories",
      targetType: "faq_category",
      newValue: { reorderedCount: items.length },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error reordering FAQ categories:", error);
    return NextResponse.json(
      { error: "Failed to reorder categories" },
      { status: 500 }
    );
  }
}
