import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/formats - List all formats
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

    const { data: formats, error } = await (supabase as any)
      .from("product_formats")
      .select("*")
      .order("name", { ascending: true });

    if (error) {
      console.error("Error fetching formats:", error);
      // If table doesn't exist, return empty array
      return NextResponse.json({ formats: [] });
    }

    return NextResponse.json({ formats: formats || [] });
  } catch (error) {
    console.error("Error fetching formats:", error);
    return NextResponse.json({ formats: [] });
  }
}

// POST /api/admin/formats - Create a new format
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

    const { data: format, error } = await (supabase as any)
      .from("product_formats")
      .insert({
        name,
        slug,
        description: description || "",
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating format:", error);
      return NextResponse.json(
        { error: "Failed to create format" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_format",
      targetType: "format",
      targetId: format.id,
      newValue: { name: format.name, slug: format.slug },
    });

    return NextResponse.json({ format }, { status: 201 });
  } catch (error) {
    console.error("Error creating format:", error);
    return NextResponse.json(
      { error: "Failed to create format" },
      { status: 500 }
    );
  }
}
