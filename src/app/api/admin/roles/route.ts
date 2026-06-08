import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { withAdminAuth } from "@/lib/admin/auth";

export const GET = withAdminAuth(async (req) => {
  const supabase = createServerSupabaseClient();
  const { data: roles, error } = await (supabase as any)
    .from("admin_roles")
    .select("*")
    .order("name", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ roles });
});

export const POST = withAdminAuth(async (req) => {
  const supabase = createServerSupabaseClient();
  const body = await req.json();
  const { name, description, permissions } = body;

  const { data: role, error } = await (supabase as any)
    .from("admin_roles")
    .insert({ name, description, permissions, is_system: false })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ role });
});
