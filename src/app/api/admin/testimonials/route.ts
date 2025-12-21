import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";

// POST /api/admin/testimonials - Add a new testimonial
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const {
      product_id,
      user_name,
      rating,
      title,
      content,
      is_featured,
      is_verified_purchase,
    } = body;

    // Validate required fields
    if (!product_id || !user_name || !title || !content || !rating) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Create the testimonial as a review
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: review, error } = await (supabase as any)
      .from("product_reviews")
      .insert({
        product_id,
        user_id: "admin-testimonial", // Special marker for admin-added testimonials
        user_name,
        user_avatar: null,
        rating,
        title,
        content,
        is_verified_purchase: is_verified_purchase || false,
        is_featured: is_featured || false,
        is_approved: true, // Auto-approve admin testimonials
        created_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ success: true, review });
  } catch (error) {
    console.error("Error adding testimonial:", error);
    return NextResponse.json(
      { error: "Failed to add testimonial" },
      { status: 500 }
    );
  }
}
