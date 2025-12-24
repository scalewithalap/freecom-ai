/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { trackSearchClick } from "@/lib/search";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/search/track - Track clicks on search results
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { query, productId, bundleId, position, searchQueryId } = body;

    if (!query || (!productId && !bundleId)) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get user ID if authenticated
    let userId: string | undefined;
    try {
      const { userId: clerkUserId } = await auth();
      if (clerkUserId) {
        const supabase = createServerSupabaseClient();

        const { data: customer } = await (supabase as any)
          .from("customers")
          .select("id")
          .eq("clerk_id", clerkUserId)
          .single();
        userId = customer?.id;
      }
    } catch (authError) {
      // Continue without user context - this is fine for anonymous users
      console.debug(
        "Auth lookup skipped:",
        authError instanceof Error ? authError.message : "unknown"
      );
    }

    await trackSearchClick({
      searchQueryId,
      query,
      productId,
      bundleId,
      position: position || 0,
      userId,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error tracking search click:", error);
    return NextResponse.json(
      { error: "Failed to track click" },
      { status: 500 }
    );
  }
}
