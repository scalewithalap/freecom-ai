import { createServerSupabaseClient } from "@/lib/supabase/server";
import { currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

// GET - Fetch prompts for frontend (with auth filtering)
export async function GET() {
  try {
    const user = await currentUser();
    const supabase = createServerSupabaseClient();

    // Get user's subscription tier if logged in
    let userTier: string | null = null;
    if (user) {
      const { data: credits } = await (supabase as any)
        .from("customer_credits")
        .select("current_tier")
        .eq("clerk_id", user.id)
        .single();
      userTier = credits?.current_tier || null;
    }

    // If not logged in, return empty (guests can't see prompts)
    if (!user) {
      return NextResponse.json({
        prompts: [],
        message: "Sign in to access prompts",
        isAuthenticated: false,
      });
    }

    // Build query based on auth state
    let query = (supabase as any)
      .from("prompts")
      .select("*")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    // If logged in but no subscription, only show free prompts
    if (!userTier || userTier === "free") {
      query = query.eq("is_premium", false);
    }
    // If subscribed (starter/pro/elite), show all prompts

    const { data: prompts, error } = await query;

    if (error) throw error;

    return NextResponse.json({
      prompts: prompts || [],
      isAuthenticated: true,
      userTier: userTier || "free",
    });
  } catch (error) {
    console.error("Error fetching prompts:", error);
    return NextResponse.json(
      { error: "Failed to fetch prompts" },
      { status: 500 }
    );
  }
}
