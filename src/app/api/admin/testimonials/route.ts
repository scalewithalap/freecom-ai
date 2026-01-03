import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { logAdminAction } from "@/lib/admin/audit-log";

// POST /api/admin/testimonials - Add a new testimonial
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext?.isAdmin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_testimonial",
      targetType: "testimonial",
      targetId: review.id,
      newValue: { user_name, title, rating },
    });

    return NextResponse.json({ success: true, review });
  } catch (error) {
    console.error("Error adding testimonial:", error);
    return NextResponse.json(
      { error: "Failed to add testimonial" },
      { status: 500 }
    );
  }
}
