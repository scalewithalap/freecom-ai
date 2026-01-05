import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/faqs/categories - List all FAQ categories
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const supabase = createServerSupabaseClient();

    // Note: Using 'any' cast since faq tables are not in generated types yet
    const { data: categories, error } = await (supabase as any)
      .from("faq_categories")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ categories: categories || [] });
  } catch (error) {
    console.error("Error fetching FAQ categories:", error);
    return NextResponse.json(
      { error: "Failed to fetch categories" },
      { status: 500 }
    );
  }
}

// POST /api/admin/faqs/categories - Create a new category
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const {
      name,
      slug,
      description,
      display_order = 0,
      icon = "help-circle",
      is_active = true,
    } = body;

    // Validate required fields
    if (!name || !slug) {
      return NextResponse.json(
        { error: "Name and slug are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Note: Using 'any' cast since faq tables are not in generated types yet
    const { data: category, error } = await (supabase as any)
      .from("faq_categories")
      .insert({
        name,
        slug: slug.toLowerCase().replace(/[^a-z0-9-]/g, "-"),
        description,
        display_order,
        icon,
        is_active,
      })
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_faq_category",
      targetType: "faq_category",
      targetId: category.id,
      newValue: { name, slug },
    });

    return NextResponse.json({ success: true, category });
  } catch (error) {
    console.error("Error creating FAQ category:", error);
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}

// PATCH /api/admin/faqs/categories - Update a category
export async function PATCH(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { id, name, slug, description, display_order, icon, is_active } =
      body;

    if (!id) {
      return NextResponse.json(
        { error: "Category ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get old value for audit log
    const { data: oldCategory } = await (supabase as any)
      .from("faq_categories")
      .select("*")
      .eq("id", id)
      .single();

    // Build update object
    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name;
    if (slug !== undefined)
      updateData.slug = slug.toLowerCase().replace(/[^a-z0-9-]/g, "-");
    if (description !== undefined) updateData.description = description;
    if (display_order !== undefined) updateData.display_order = display_order;
    if (icon !== undefined) updateData.icon = icon;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data: category, error } = await (supabase as any)
      .from("faq_categories")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_faq_category",
      targetType: "faq_category",
      targetId: id,
      oldValue: oldCategory || undefined,
      newValue: updateData,
    });

    return NextResponse.json({ success: true, category });
  } catch (error) {
    console.error("Error updating FAQ category:", error);
    return NextResponse.json(
      { error: "Failed to update category" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/faqs/categories - Delete a category
export async function DELETE(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Category ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get category for audit log
    const { data: oldCategory } = await (supabase as any)
      .from("faq_categories")
      .select("*")
      .eq("id", id)
      .single();

    const { error } = await (supabase as any)
      .from("faq_categories")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_faq_category",
      targetType: "faq_category",
      targetId: id,
      oldValue: oldCategory || undefined,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting FAQ category:", error);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
