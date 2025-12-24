import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/cart/restore/[token] - Restore a saved cart
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await params;

    if (!token) {
      return NextResponse.json(
        { error: "Recovery token is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Find the cart by recovery token
    const { data: cart, error } = await (
      supabase as ReturnType<typeof createServerSupabaseClient>
    )
      .from("abandoned_carts")
      .select("*")
      .eq("recovery_token", token)
      .single();

    if (error || !cart) {
      return NextResponse.json(
        { error: "Cart not found or has expired" },
        { status: 404 }
      );
    }

    // Mark cart as recovered
    await (supabase as ReturnType<typeof createServerSupabaseClient>)
      .from("abandoned_carts")
      .update({
        recovered: true,
        recovered_at: new Date().toISOString(),
      })
      .eq("id", cart.id);

    return NextResponse.json({
      success: true,
      items: cart.cart_items || [],
      email: cart.email,
    });
  } catch (error) {
    console.error("Error restoring cart:", error);
    return NextResponse.json(
      { error: "Failed to restore cart" },
      { status: 500 }
    );
  }
}
