import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/popups/[id] - Get single popup
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    const { data: popup, error } = await (supabase as any)
      .from("marketing_popups")
      .select("*")
      .eq("id", id)
      .single();

    if (error) throw error;

    if (!popup) {
      return NextResponse.json({ error: "Popup not found" }, { status: 404 });
    }

    return NextResponse.json({ popup });
  } catch (error) {
    console.error("Error fetching popup:", error);
    return NextResponse.json(
      { error: "Failed to fetch popup" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/popups/[id] - Update popup
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const supabase = createServerSupabaseClient();

    // Build update object with only provided fields
    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    const allowedFields = [
      "name",
      "slug",
      "is_active",
      "target_audience",
      "show_on_pages",
      "trigger_type",
      "trigger_delay_seconds",
      "trigger_scroll_percent",
      "frequency",
      "cooldown_hours",
      "position",
      "animation",
      "title",
      "description",
      "button_text",
      "button_url",
      "image_url",
      "success_title",
      "success_message",
      "footer_text",
      "show_email_field",
      "show_name_field",
      "email_required",
    ];

    allowedFields.forEach((field) => {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    });

    const { data: popup, error } = await (supabase as any)
      .from("marketing_popups")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_popup",
      targetType: "popup",
      targetId: id,
      newValue: updateData,
    });

    return NextResponse.json({ popup });
  } catch (error) {
    console.error("Error updating popup:", error);
    return NextResponse.json(
      { error: "Failed to update popup" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/popups/[id] - Delete popup
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { id } = await params;
    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("marketing_popups")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_popup",
      targetType: "popup",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting popup:", error);
    return NextResponse.json(
      { error: "Failed to delete popup" },
      { status: 500 }
    );
  }
}
