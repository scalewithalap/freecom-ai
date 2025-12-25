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
}

/**
 * Verify if the current user is an admin
 * Checks against both hardcoded emails and database admin_emails table
 */
export async function verifyAdmin(): Promise<AdminContext | null> {
  try {
    const { userId } = await auth();
    if (!userId) return null;

    const user = await currentUser();
    if (!user) return null;

    const email = user.emailAddresses[0]?.emailAddress;
    if (!email) return null;

    // Check hardcoded admin list first (fast)
    if (ADMIN_EMAILS.includes(email.toLowerCase())) {
      return { userId, email, isAdmin: true };
    }

    // Check database admin_emails table
    const supabase = createServerSupabaseClient();

    const { data: adminEmail } = await (supabase as any)
      .from("admin_emails")
      .select("email")
      .eq("email", email.toLowerCase())
      .single();

    if (adminEmail) {
      return { userId, email, isAdmin: true };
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
  handler: (req: NextRequest, context: AdminContext) => Promise<NextResponse>
) {
  return async (req: NextRequest) => {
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

    return handler(req, adminContext);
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
