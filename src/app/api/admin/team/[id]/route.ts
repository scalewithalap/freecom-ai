import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { withAdminAuth } from "@/lib/admin/auth";
import { clerkClient } from "@clerk/nextjs/server";

export const DELETE = withAdminAuth(async (req, ctx) => {
  const { id } = await ctx.params;
  const supabase = createServerSupabaseClient();

  try {
    // 1. Get the team member to find their Clerk ID
    const { data: member, error: fetchError } = await (supabase as any)
      .from("team_members")
      .select("clerk_id")
      .eq("id", id)
      .single();

    if (fetchError || !member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    // 2. Delete from Clerk
    if (member.clerk_id) {
      try {
        const client = await clerkClient();
        await client.users.deleteUser(member.clerk_id);
      } catch (clerkError: any) {
        console.error("Error deleting from Clerk:", clerkError);
        // Continue to delete from DB even if Clerk fails (might already be deleted)
      }
    }

    // 3. Delete from Supabase
    const { error: deleteError } = await (supabase as any)
      .from("team_members")
      .delete()
      .eq("id", id);

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Failed to delete team member:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
});

// Update role (PUT) handler from the missing route mentioned in front-end code
export const PUT = withAdminAuth(async (req, ctx) => {
  const { id } = await ctx.params;
  const supabase = createServerSupabaseClient();
  const body = await req.json();
  const { roleId } = body;

  if (!roleId) {
    return NextResponse.json({ error: "Missing roleId" }, { status: 400 });
  }

  const { error } = await (supabase as any)
    .from("team_members")
    .update({ role_id: roleId })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
});
