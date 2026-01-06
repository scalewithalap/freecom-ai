/**
 * Admin Content Types API
 * CRUD operations for AI Studio content types
 */

import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ContentType {
  id: string;
  key: string;
  label: string;
  icon: string;
  system_prompt: string | null;
  placeholder: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// GET - List all content types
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

    const { data: contentTypes, error } = await (supabase as any)
      .from("ai_content_types")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) {
      console.error("Error fetching content types:", error);
      return NextResponse.json(
        { error: "Failed to fetch content types" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      contentTypes: (contentTypes as ContentType[]) || [],
    });
  } catch (error) {
    console.error("Error in content types GET:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create new content type
export async function POST(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const {
      key,
      label,
      icon,
      system_prompt,
      placeholder,
      display_order,
      is_active,
    } = body;

    if (!key || !label) {
      return NextResponse.json(
        { error: "Key and label are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: created, error } = await (supabase as any)
      .from("ai_content_types")
      .insert({
        key,
        label,
        icon: icon || "✨",
        system_prompt: system_prompt || null,
        placeholder: placeholder || null,
        display_order: display_order || 0,
        is_active: is_active !== false,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating content type:", error);
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "A content type with this key already exists" },
          { status: 400 }
        );
      }
      return NextResponse.json(
        { error: "Failed to create content type" },
        { status: 500 }
      );
    }

    return NextResponse.json({ contentType: created as ContentType });
  } catch (error) {
    console.error("Error in content types POST:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update content type
export async function PUT(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const {
      id,
      key,
      label,
      icon,
      system_prompt,
      placeholder,
      display_order,
      is_active,
    } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Content type ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const updateData: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (key !== undefined) updateData.key = key;
    if (label !== undefined) updateData.label = label;
    if (icon !== undefined) updateData.icon = icon;
    if (system_prompt !== undefined) updateData.system_prompt = system_prompt;
    if (placeholder !== undefined) updateData.placeholder = placeholder;
    if (display_order !== undefined) updateData.display_order = display_order;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data: updated, error } = await (supabase as any)
      .from("ai_content_types")
      .update(updateData)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating content type:", error);
      return NextResponse.json(
        { error: "Failed to update content type" },
        { status: 500 }
      );
    }

    return NextResponse.json({ contentType: updated as ContentType });
  } catch (error) {
    console.error("Error in content types PUT:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Delete content type
export async function DELETE(request: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Content type ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("ai_content_types")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting content type:", error);
      return NextResponse.json(
        { error: "Failed to delete content type" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in content types DELETE:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
