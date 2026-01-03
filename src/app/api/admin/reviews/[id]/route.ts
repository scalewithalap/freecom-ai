import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// PATCH /api/admin/reviews/[id] - Update review (approve, feature, etc.)
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();

    const supabase = createServerSupabaseClient();

    // Update the review
    const { data: review, error } = await (supabase as any)
      .from("product_reviews")
      .update(body)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_review",
      targetType: "review",
      targetId: id,
      newValue: body,
    });

    return NextResponse.json({ review });
  } catch (error) {
    console.error("Error updating review:", error);
    return NextResponse.json(
      { error: "Failed to update review" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/reviews/[id] - Delete a review
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;

    const supabase = createServerSupabaseClient();

    // Delete the review
    const { error } = await (supabase as any)
      .from("product_reviews")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_review",
      targetType: "review",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting review:", error);
    return NextResponse.json(
      { error: "Failed to delete review" },
      { status: 500 }
    );
  }
}
