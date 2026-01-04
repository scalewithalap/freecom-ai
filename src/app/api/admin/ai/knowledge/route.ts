/**
 * AI Knowledge Base Admin API
 * CRUD operations for AI support knowledge entries
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Admin email check
const ADMIN_EMAILS = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",").map(
  (email) => email.trim().toLowerCase()
);

async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createServerSupabaseClient();
  const { data: customer } = await (supabase as any)
    .from("customers")
    .select("email")
    .eq("clerk_id", userId)
    .single();

  return customer && ADMIN_EMAILS?.includes(customer.email?.toLowerCase());
}

// GET - Fetch all knowledge entries
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId || !(await isAdmin(userId))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    const { data: entries, error } = await (supabase as any)
      .from("ai_support_knowledge")
      .select("*")
      .order("category", { ascending: true })
      .order("display_order", { ascending: true });

    if (error) {
      console.error("Error fetching knowledge entries:", error);
      return NextResponse.json(
        { error: "Failed to fetch entries" },
        { status: 500 }
      );
    }

    // Transform to match frontend interface
    const transformedEntries = (entries || []).map(
      (entry: Record<string, unknown>) => ({
        id: entry.id,
        category: entry.category,
        question: entry.question,
        answer: entry.answer,
        keywords: entry.keywords || [],
        usageCount: entry.usage_count || 0,
        helpfulCount: entry.helpful_count || 0,
        notHelpfulCount: entry.not_helpful_count || 0,
        isActive: entry.is_active ?? true,
        displayOrder: entry.display_order || 0,
      })
    );

    return NextResponse.json({ entries: transformedEntries });
  } catch (error) {
    console.error("Error in knowledge GET:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Create new entry
export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId || !(await isAdmin(userId))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { category, question, answer, keywords, isActive, displayOrder } =
      body;

    if (!question || !answer) {
      return NextResponse.json(
        { error: "Question and answer are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { data: entry, error } = await (supabase as any)
      .from("ai_support_knowledge")
      .insert({
        category: category || "General",
        question,
        answer,
        keywords: keywords || [],
        is_active: isActive ?? true,
        display_order: displayOrder || 0,
      })
      .select()
      .single();

    if (error) {
      console.error("Error creating knowledge entry:", error);
      return NextResponse.json(
        { error: "Failed to create entry" },
        { status: 500 }
      );
    }

    return NextResponse.json({ entry, success: true });
  } catch (error) {
    console.error("Error in knowledge POST:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update entry
export async function PUT(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId || !(await isAdmin(userId))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { id, category, question, answer, keywords, isActive, displayOrder } =
      body;

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    const { data: entry, error } = await (supabase as any)
      .from("ai_support_knowledge")
      .update({
        category,
        question,
        answer,
        keywords,
        is_active: isActive,
        display_order: displayOrder,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Error updating knowledge entry:", error);
      return NextResponse.json(
        { error: "Failed to update entry" },
        { status: 500 }
      );
    }

    return NextResponse.json({ entry, success: true });
  } catch (error) {
    console.error("Error in knowledge PUT:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Remove entry
export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId || !(await isAdmin(userId))) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("ai_support_knowledge")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting knowledge entry:", error);
      return NextResponse.json(
        { error: "Failed to delete entry" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in knowledge DELETE:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
