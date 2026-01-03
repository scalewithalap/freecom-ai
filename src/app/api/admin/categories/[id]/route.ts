import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/categories/[id] - Get single category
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

    const { data: category, error } = await (supabase as any)
      .from("categories")
      .select("*")
      .eq("id", id)
      .single();

    if (error || !category) {
      return NextResponse.json(
        { error: "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ category });
  } catch (error) {
    console.error("Error fetching category:", error);
    return NextResponse.json(
      { error: "Failed to fetch category" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/categories/[id] - Update category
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
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    // First, fetch the current category to check if slug is changing
    const { data: currentCategory } = await (supabase as any)
      .from("categories")
      .select("slug")
      .eq("id", id)
      .single();

    const oldSlug = currentCategory?.slug;
    const newSlug = body.slug;

    const updateData: Record<string, unknown> = {};
    if (body.name !== undefined) updateData.name = body.name;
    if (body.slug !== undefined) updateData.slug = body.slug;
    if (body.description !== undefined)
      updateData.description = body.description;
    if (body.is_active !== undefined) updateData.is_active = body.is_active;

    const { data: category, error } = await (supabase as any)
      .from("categories")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating category:", error);
      return NextResponse.json(
        { error: "Failed to update category" },
        { status: 500 }
      );
    }

    // If slug changed, update all related blog posts and products
    if (oldSlug && newSlug && oldSlug !== newSlug) {
      // Update blog_posts that reference the old category slug
      const { error: blogUpdateError } = await (supabase as any)
        .from("blog_posts")
        .update({ category: newSlug })
        .eq("category", oldSlug);

      if (blogUpdateError) {
        console.error("Error updating blog posts category:", blogUpdateError);
      }

      // Update products that reference the old category slug
      const { error: productUpdateError } = await (supabase as any)
        .from("products")
        .update({ category: newSlug })
        .eq("category", oldSlug);

      if (productUpdateError) {
        console.error("Error updating products category:", productUpdateError);
      }
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_category",
      targetType: "category",
      targetId: id,
      newValue: updateData,
    });

    return NextResponse.json({ category });
  } catch (error) {
    console.error("Error updating category:", error);
    return NextResponse.json(
      { error: "Failed to update category" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/categories/[id] - Delete category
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
      .from("categories")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting category:", error);
      return NextResponse.json(
        { error: "Failed to delete category" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "delete_category",
      targetType: "category",
      targetId: id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting category:", error);
    return NextResponse.json(
      { error: "Failed to delete category" },
      { status: 500 }
    );
  }
}
