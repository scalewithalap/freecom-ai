import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/products/[slug]/views - Track a product view
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;

    // Get session ID from cookie or generate one
    const sessionId =
      request.cookies.get("session_id")?.value ||
      Math.random().toString(36).substring(2);

    const supabase = createServerSupabaseClient();

    // First, get the product ID from the slug (slug could be the ID or the actual slug)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let productId = slug;

    // Check if slug is a UUID format, otherwise look up by slug
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(slug)) {
      // Look up product by slug to get ID
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: product } = await (supabase as any)
        .from("products")
        .select("id")
        .eq("slug", slug)
        .single();

      if (product) {
        productId = product.id;
      }
    }

    // Check if this session already viewed this product in the last hour
    // to avoid counting refreshes
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existingView } = await (supabase as any)
      .from("product_views")
      .select("id")
      .eq("product_id", productId)
      .eq("session_id", sessionId)
      .gte("created_at", oneHourAgo)
      .single();

    if (existingView) {
      // Already counted this view recently
      return NextResponse.json({ success: true, counted: false });
    }

    // Record the view
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("product_views").insert({
      product_id: productId,
      session_id: sessionId,
    });

    if (error) {
      console.error("Error recording product view:", error);
      // Don't fail the request, just log it
      return NextResponse.json({ success: true, counted: false });
    }

    const response = NextResponse.json({ success: true, counted: true });

    // Set session cookie if not present
    if (!request.cookies.get("session_id")) {
      response.cookies.set("session_id", sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 365, // 1 year
      });
    }

    return response;
  } catch (error) {
    console.error("Error tracking product view:", error);
    return NextResponse.json({ success: false }, { status: 500 });
  }
}
