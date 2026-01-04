/**
 * Admin Credit Packs API
 * GET - List all credit packs
 * POST - Create a new pack
 * PUT - Update an existing pack
 * DELETE - Delete a pack
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Admin email check
const ADMIN_EMAILS = (process.env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase());

async function isAdmin(): Promise<boolean> {
  const { userId } = await auth();
  if (!userId) return false;

  const supabase = createServerSupabaseClient();
  const { data: customer } = await (
    supabase as ReturnType<typeof createServerSupabaseClient>
  )
    .from("customers")
    .select("email")
    .eq("clerk_id", userId)
    .single();

  return customer?.email
    ? ADMIN_EMAILS.includes(customer.email.toLowerCase())
    : false;
}

export async function GET() {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const supabase = createServerSupabaseClient();

    const { data: packs, error } = await (supabase as any)
      .from("credit_packs")
      .select("*")
      .order("display_order", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ packs: packs || [] });
  } catch (error) {
    console.error("Error fetching credit packs:", error);
    return NextResponse.json(
      { error: "Failed to fetch credit packs" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const supabase = createServerSupabaseClient();

    // Validate required fields
    if (!body.name || !body.slug || !body.credits || !body.price) {
      return NextResponse.json(
        { error: "Name, slug, credits, and price are required" },
        { status: 400 }
      );
    }

    const packData = {
      name: body.name,
      slug: body.slug,
      description: body.description || null,
      credits: body.credits,
      price: body.price,
      currency: body.currency || "USD",
      badge_text: body.badge_text || null,
      badge_color: body.badge_color || "#6366f1",
      is_popular: body.is_popular || false,
      is_active: body.is_active !== false,
      display_order: body.display_order || 0,
      paddle_price_id: body.paddle_price_id || null,
    };

    const { data, error } = await (supabase as any)
      .from("credit_packs")
      .insert(packData)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ pack: data });
  } catch (error: unknown) {
    console.error("Error creating credit pack:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create credit pack";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const body = await request.json();
    const supabase = createServerSupabaseClient();

    if (!body.id) {
      return NextResponse.json(
        { error: "Pack ID is required" },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};

    const allowedFields = [
      "name",
      "slug",
      "description",
      "credits",
      "price",
      "currency",
      "badge_text",
      "badge_color",
      "is_popular",
      "is_active",
      "display_order",
      "paddle_price_id",
    ];

    for (const field of allowedFields) {
      if (field in body) {
        updateData[field] = body[field];
      }
    }

    updateData.updated_at = new Date().toISOString();

    const { data, error } = await (supabase as any)
      .from("credit_packs")
      .update(updateData)
      .eq("id", body.id)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ pack: data });
  } catch (error: unknown) {
    console.error("Error updating credit pack:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update credit pack";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const packId = searchParams.get("id");

    if (!packId) {
      return NextResponse.json(
        { error: "Pack ID is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("credit_packs")
      .delete()
      .eq("id", packId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Error deleting credit pack:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete credit pack";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
