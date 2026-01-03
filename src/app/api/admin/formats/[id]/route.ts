import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/formats/[id] - Get single format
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

  const { id } = await params;

  try {
    const supabase = createServerSupabaseClient();

    const { data: format, error } = await (supabase as any)
      .from("product_formats")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !format) {
      return NextResponse.json({ error: "Format not found" }, { status: 404 });
    }

    return NextResponse.json({ format });
  } catch (error) {
    console.error("Error fetching format:", error);
    return NextResponse.json(
      { error: "Failed to fetch format" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/formats/[id] - Update format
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

  const { id } = await params;

  try {
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    const updates: Record<string, unknown> = {};
    if (body.name !== undefined) updates.name = body.name;
    if (body.slug !== undefined) updates.slug = body.slug;
    if (body.description !== undefined) updates.description = body.description;
    if (body.is_active !== undefined) updates.is_active = body.is_active;

    const { data: format, error } = await (supabase as any)
      .from("product_formats")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating format:", error);
      return NextResponse.json(
        { error: "Failed to update format" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_format",
      targetType: "format",
      targetId: id,
      newValue: updates,
    });

    return NextResponse.json({ format });
  } catch (error) {
    console.error("Error updating format:", error);
    return NextResponse.json(
      { error: "Failed to update format" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/formats/[id] - Delete format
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

  const { id } = await params;

  try {
    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("product_formats")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting format:", error);
      return NextResponse.json(
        { error: "Failed to delete format" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_format",
      targetType: "format",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting format:", error);
    return NextResponse.json(
      { error: "Failed to delete format" },
      { status: 500 }
    );
  }
}
