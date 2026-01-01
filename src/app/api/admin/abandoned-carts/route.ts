import { NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/admin/abandoned-carts - Get all abandoned carts
export async function GET() {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();

    const { data: carts, error } = await (supabase as any)
      .from("abandoned_carts")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      console.error("Abandoned carts fetch error:", error);
      return NextResponse.json(
        { error: "Failed to fetch abandoned carts" },
        { status: 500 }
      );
    }

    return NextResponse.json({ carts: carts || [] });
  } catch (error) {
    console.error("Abandoned carts error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
