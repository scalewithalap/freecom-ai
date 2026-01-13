import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { withAdminAuth } from "@/lib/admin/auth";
import { clerkClient } from "@clerk/nextjs/server";

export const GET = withAdminAuth(async () => {
  const supabase = createServerSupabaseClient();
  const { data: members, error } = await (supabase as any)
    .from("team_members")
    .select(
      `
      *,
      role:admin_roles(id, name)
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ members });
});

export const POST = withAdminAuth(async (req) => {
  const supabase = createServerSupabaseClient();
  const body = await req.json();
  const { email, password, firstName, lastName, roleId } = body;

  if (!email || !password || !firstName || !lastName || !roleId) {
    return NextResponse.json(
      {
        error:
          "Missing required fields: email, password, firstName, lastName, roleId",
      },
      { status: 400 }
    );
  }

  try {
    // 1. Create User in Clerk
    const client = await clerkClient();
    const user = await client.users.createUser({
      emailAddress: [email],
      password,
      firstName,
      lastName,
      skipPasswordChecks: false, // Enforce security
      skipPasswordRequirement: false,
      legalAcceptedAt: new Date(),
    });

    // 2. Add to team_members
    const { data: member, error } = await (supabase as any)
      .from("team_members")
      .insert({
        clerk_id: user.id,
        email,
        first_name: firstName,
        last_name: lastName,
        role_id: roleId,
      })
      .select()
      .single();

    if (error) {
      // Rollback Clerk user if DB fails (manual compensation)
      await client.users.deleteUser(user.id);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ member });
  } catch (error: any) {
    console.error("Failed to add team member:", JSON.stringify(error, null, 2));

    // Handle Clerk errors specifically
    if (error?.errors?.[0]?.message) {
      return NextResponse.json(
        { error: error.errors[0].message },
        { status: 400 }
      );
    }

    // Clerk errors (e.g. password too short, email taken)
    return NextResponse.json(
      { error: error.message || "Failed to create user" },
      { status: 400 }
    );
  }
});
