import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

interface RouteParams {
  params: Promise<{ id: string }>;
}

// GET /api/admin/faqs/[id] - Get a single FAQ
export async function GET(req: NextRequest, { params }: RouteParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    // Note: Using 'any' cast since faq tables are not in generated types yet
    const { data: faq, error } = await (supabase as any)
      .from("faqs")
      .select(
        `
        *,
        category:faq_categories(id, name, slug, icon)
      `
      )
      .eq("id", id)
      .single();

    if (error) throw error;
    if (!faq) {
      return NextResponse.json({ error: "FAQ not found" }, { status: 404 });
    }

    return NextResponse.json({ faq });
  } catch (error) {
    console.error("Error fetching FAQ:", error);
    return NextResponse.json({ error: "Failed to fetch FAQ" }, { status: 500 });
  }
}

// PATCH /api/admin/faqs/[id] - Update a FAQ
export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const {
      category_id,
      question,
      answer,
      display_order,
      is_featured,
      is_active,
    } = body;

    const supabase = createServerSupabaseClient();

    // Get old value for audit log
    const { data: oldFaq } = await (supabase as any)
      .from("faqs")
      .select("*")
      .eq("id", id)
      .single();

    // Build update object with only provided fields
    const updateData: Record<string, unknown> = {};
    if (category_id !== undefined) updateData.category_id = category_id;
    if (question !== undefined) updateData.question = question;
    if (answer !== undefined) updateData.answer = answer;
    if (display_order !== undefined) updateData.display_order = display_order;
    if (is_featured !== undefined) updateData.is_featured = is_featured;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data: faq, error } = await (supabase as any)
      .from("faqs")
      .update(updateData)
      .eq("id", id)
      .select(
        `
        *,
        category:faq_categories(id, name, slug, icon)
      `
      )
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_faq",
      targetType: "faq",
      targetId: id,
      oldValue: oldFaq || undefined,
      newValue: updateData,
    });

    return NextResponse.json({ success: true, faq });
  } catch (error) {
    console.error("Error updating FAQ:", error);
    return NextResponse.json(
      { error: "Failed to update FAQ" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/faqs/[id] - Delete a FAQ
export async function DELETE(req: NextRequest, { params }: RouteParams) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    // Get FAQ for audit log
    const { data: oldFaq } = await (supabase as any)
      .from("faqs")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await (supabase as any)
      .from("faqs")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_faq",
      targetType: "faq",
      targetId: id,
      oldValue: oldFaq || undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting FAQ:", error);
    return NextResponse.json(
      { error: "Failed to delete FAQ" },
      { status: 500 }
    );
  }
}
