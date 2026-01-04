/**
 * GET /api/credits/history
 * Returns credit transaction history for current user
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getCreditHistory } from "@/lib/credits";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse query params
    const { searchParams } = new URL(request.url);
    const limit = Math.min(
      parseInt(searchParams.get("limit") || "50", 10),
      100 // Max 100 records
    );

    // Get customer ID
    const supabase = createServerSupabaseClient();
    const { data: customer } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({
        transactions: [],
        total: 0,
      });
    }

    // Get transaction history
    const transactions = await getCreditHistory(customer.id, limit);

    return NextResponse.json({
      transactions,
      total: transactions.length,
    });
  } catch (error) {
    console.error("Error fetching credit history:", error);
    return NextResponse.json(
      { error: "Failed to fetch credit history" },
      { status: 500 }
    );
  }
}
