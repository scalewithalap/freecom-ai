import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { withAdminAuth } from "@/lib/admin/auth";
import { clerkClient } from "@clerk/nextjs/server";

export const PUT = withAdminAuth(async (req) => {
  const supabase = createServerSupabaseClient();
  const id = req.url.split("/").pop();
  const body = await req.json();
  const { roleId } = body;

  const { data: member, error } = await supabase
    .from("team_members")
    .update({ role_id: roleId })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ member });
});

export const DELETE = withAdminAuth(async (req) => {
  const supabase = createServerSupabaseClient();
  const id = req.url.split("/").pop();

  // Get member to find clerk_id
  const { data: member } = await supabase.from("team_members").select("clerk_id").eq("id", id).single();

  if (member?.clerk_id) {
    try {
        const client = await clerkClient();
        await client.users.deleteUser(member.clerk_id);
    } catch (e) {
        console.error("Failed to delete Clerk user", e);
        // Continue to delete from DB anyway
    }
  }

  const { error } = await supabase
    .from("team_members")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
});
