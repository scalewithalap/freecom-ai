import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { withAdminAuth } from "@/lib/admin/auth";

export const PUT = withAdminAuth(async (req, ctx) => {
  const supabase = createServerSupabaseClient();
  const body = await req.json();
  const { name, description, permissions } = body;
  // Use params from request if not in ctx (Next.js App Router weirdness with wrappers)
  // Actually, ctx here is AdminContext. The route params are the second arg to the handler.
  // Wait, withAdminAuth wrapper signature is (req, context). It swallows route params.
  // I need to adjust `withAdminAuth` or parse ID from URL.
  // Let's parse ID from URL for simplicity.
  const id = req.url.split("/").pop();

  const { data: role, error } = await (supabase as any)
    .from("admin_roles")
    .update({ name, description, permissions })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ role });
});

export const DELETE = withAdminAuth(async (req, ctx) => {
  const supabase = createServerSupabaseClient();
  const id = req.url.split("/").pop();

  // Check if system
  const { data: existing } = await (supabase as any).from("admin_roles").select("is_system").eq("id", id).single();
  if (existing?.is_system) {
    return NextResponse.json({ error: "Cannot delete system role" }, { status: 400 });
  }

  const { error } = await (supabase as any)
    .from("admin_roles")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
});
