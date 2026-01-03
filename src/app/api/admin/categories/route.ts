import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/categories - List all categories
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

    const { data: categories, error } = await (supabase as any)
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.error("Error fetching categories:", error);
      // If table doesn't exist, return empty array
      return NextResponse.json({ categories: [] });
    }

    return NextResponse.json({ categories: categories || [] });
  } catch (error) {
    console.error("Error fetching categories:", error);
    return NextResponse.json({ categories: [] });
  }
}

// POST /api/admin/categories - Create a new category
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    const { name, slug, description } = body;
    if (!name || !slug) {
      return NextResponse.json(
        { error: "Missing required fields: name, slug" },
        { status: 400 }
      );
    }

    const { data: category, error } = await (supabase as any)
      .from("categories")
      .insert({
        name,
        slug,
        description: description || "",
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating category:", error);
      return NextResponse.json(
        { error: "Failed to create category" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_category",
      targetType: "category",
      targetId: category.id,
      newValue: { name: category.name, slug: category.slug },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    console.error("Error creating category:", error);
    return NextResponse.json(
      { error: "Failed to create category" },
      { status: 500 }
    );
  }
}
