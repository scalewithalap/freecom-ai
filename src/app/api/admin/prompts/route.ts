import { createServerSupabaseClient } from "@/lib/supabase/server";
import { currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase());

async function isAdmin() {
  const user = await currentUser();
  if (!user) return false;
  const email = user.emailAddresses[0]?.emailAddress?.toLowerCase();
  return email ? ADMIN_EMAILS.includes(email) : false;
}

// GET - Fetch prompts (with optional filters)
export async function GET(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const isPremium = searchParams.get("is_premium");

    let query = (supabase as any)
      .from("prompts")
      .select("*")
      .order("display_order", { ascending: true });

    if (category && category !== "all") {
      query = query.eq("category", category);
    }
    if (isPremium !== null && isPremium !== "") {
      query = query.eq("is_premium", isPremium === "true");
    }

    const { data: prompts, error } = await query;

    if (error) throw error;

    return NextResponse.json({ prompts: prompts || [] });
  } catch (error) {
    console.error("Error fetching prompts:", error);
    return NextResponse.json(
      { error: "Failed to fetch prompts" },
      { status: 500 }
    );
  }
}

// POST - Create new prompt
export async function POST(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const body = await request.json();

    const { data: prompt, error } = await (supabase as any)
      .from("prompts")
      .insert({
        title: body.title,
        description: body.description || null,
        prompt_text: body.prompt_text,
        category: body.category || "general",
        tags: body.tags || [],
        target_ai: body.target_ai || "universal",
        is_premium: body.is_premium || false,
        is_active: body.is_active ?? true,
        display_order: body.display_order || 0,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ prompt });
  } catch (error) {
    console.error("Error creating prompt:", error);
    return NextResponse.json(
      { error: "Failed to create prompt" },
      { status: 500 }
    );
  }
}

// PUT - Update prompt
export async function PUT(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const body = await request.json();
    const { id, ...updateData } = body;

    if (!id) {
      return NextResponse.json(
        { error: "Prompt ID required" },
        { status: 400 }
      );
    }

    const { data: prompt, error } = await (supabase as any)
      .from("prompts")
      .update({
        ...updateData,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ prompt });
  } catch (error) {
    console.error("Error updating prompt:", error);
    return NextResponse.json(
      { error: "Failed to update prompt" },
      { status: 500 }
    );
  }
}

// DELETE - Delete prompt
export async function DELETE(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Prompt ID required" },
        { status: 400 }
      );
    }

    const { error } = await (supabase as any)
      .from("prompts")
      .delete()
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting prompt:", error);
    return NextResponse.json(
      { error: "Failed to delete prompt" },
      { status: 500 }
    );
  }
}
