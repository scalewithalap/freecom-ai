import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// Admin emails from environment variable (use ADMIN_EMAILS in .env.local)
// Format: comma-separated list, e.g., "admin1@example.com,admin2@example.com"
const ADMIN_EMAILS =
  process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean) || [];

// Export for use in other files that need admin verification
export { ADMIN_EMAILS };

export interface AdminContext {
  userId: string;
  email: string;
  isAdmin: boolean;
  role?: string;
  permissions?: string[];
}

/**
 * Verify if the current user is an admin
 * Checks against hardcoded emails, admin_emails table, AND team_members table
 */
export async function verifyAdmin(): Promise<AdminContext | null> {
  try {
    const { userId } = await auth();
    if (!userId) return null;

    const user = await currentUser();
    if (!user) return null;

    const email = user.emailAddresses[0]?.emailAddress;
    if (!email) return null;

    // 1. Super Admin (Hardcoded or admin_emails) gets wildcard access
    if (ADMIN_EMAILS.includes(email.toLowerCase())) {
      return {
        userId,
        email,
        isAdmin: true,
        role: "Super Admin",
        permissions: ["*"],
      };
    }

    const supabase = createServerSupabaseClient();

    // 2. Check admin_emails table (Legacy/Super Admin whitelist)
    const { data: adminEmail } = await (supabase as any)
      .from("admin_emails")
      .select("email")
      .eq("email", email.toLowerCase())
      .single();

    if (adminEmail) {
      return {
        userId,
        email,
        isAdmin: true,
        role: "Super Admin",
        permissions: ["*"],
      };
    }

    // 3. Check team_members table (RBAC)
    const { data: teamMember } = await (supabase as any)
      .from("team_members")
      .select(
        `
        id,
        role:admin_roles (
          name,
          permissions
        )
      `
      )
      .eq("email", email.toLowerCase())
      .single();

    if (teamMember && teamMember.role) {
      return {
        userId,
        email,
        isAdmin: true,
        role: teamMember.role.name,
        permissions: teamMember.role.permissions,
      };
    }

    return { userId, email, isAdmin: false };
  } catch (error) {
    console.error("Admin verification error:", error);
    return null;
  }
}

/**
 * Middleware wrapper for admin-only API routes
 */
export function withAdminAuth(
  handler: (
    req: NextRequest,
    context: AdminContext & Record<string, any>
  ) => Promise<NextResponse>
) {
  return async (req: NextRequest, context: any) => {
    const adminContext = await verifyAdmin();

    if (!adminContext) {
      return NextResponse.json(
        { error: "Unauthorized - Please sign in" },
        { status: 401 }
      );
    }

    if (!adminContext.isAdmin) {
      return NextResponse.json(
        { error: "Forbidden - Admin access required" },
        { status: 403 }
      );
    }

    // Merge route context (params) with admin context
    return handler(req, { ...adminContext, ...context });
  };
}

/**
 * Add an email to the admin list in database
 */
export async function addAdminEmail(email: string): Promise<boolean> {
  try {
    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("admin_emails")
      .insert({ email: email.toLowerCase() });

    return !error;
  } catch {
    return false;
  }
}

/**
 * Remove an email from the admin list in database
 */
export async function removeAdminEmail(email: string): Promise<boolean> {
  try {
    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("admin_emails")
      .delete()
      .eq("email", email.toLowerCase());

    return !error;
  } catch {
    return false;
  }
}
