import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CacheInvalidation } from "@/lib/cache";
import { logAdminAction } from "@/lib/admin/audit-log";

// GET /api/admin/content - Get all CMS content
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

    const { data: content, error } = await (supabase as any)
      .from("cms_content")
      .select("*")
      .order("key");

    if (error) throw error;

    // Convert to key-value object for easier access
    const contentMap: Record<string, unknown> = {};
    content?.forEach(
      (item: {
        key: string;
        id: string;
        content_type: string;
        value: unknown;
      }) => {
        contentMap[item.key] = {
          id: item.id,
          type: item.content_type,
          value: item.value,
        };
      }
    );

    return NextResponse.json({ content: contentMap, items: content });
  } catch (error) {
    console.error("Error fetching content:", error);
    return NextResponse.json(
      { error: "Failed to fetch content" },
      { status: 500 }
    );
  }
}

// PUT /api/admin/content - Update CMS content
export async function PUT(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { key, value, content_type } = await req.json();

    if (!key || value === undefined) {
      return NextResponse.json(
        { error: "Key and value are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Upsert content (insert or update)

    const { data, error } = await (supabase as any)
      .from("cms_content")
      .upsert(
        {
          key,
          value: typeof value === "string" ? { text: value } : value,
          content_type: content_type || "text",
        },
        { onConflict: "key" }
      )
      .select()
      .single();

    if (error) throw error;

    // Invalidate CMS cache so changes are reflected immediately
    CacheInvalidation.cms();

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "update_cms_content",
      targetType: "cms_content",
      targetId: data.id,
      newValue: { key, content_type },
    });

    return NextResponse.json({ content: data });
  } catch (error) {
    console.error("Error updating content:", error);
    return NextResponse.json(
      { error: "Failed to update content" },
      { status: 500 }
    );
  }
}

// POST /api/admin/content - Create new CMS content key
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { key, value, content_type } = await req.json();

    if (!key) {
      return NextResponse.json({ error: "Key is required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    const { data, error } = await (supabase as any)
      .from("cms_content")
      .insert({
        key,
        value: value || { text: "" },
        content_type: content_type || "text",
      })
      .select()
      .single();

    if (error) throw error;

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_cms_content",
      targetType: "cms_content",
      targetId: data.id,
      newValue: { key, content_type },
    });

    return NextResponse.json({ content: data }, { status: 201 });
  } catch (error) {
    console.error("Error creating content:", error);
    return NextResponse.json(
      { error: "Failed to create content" },
      { status: 500 }
    );
  }
}
