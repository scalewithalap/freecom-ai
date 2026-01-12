import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { siteConfig } from "@/lib/site-config";

// GET /api/testimonials - Get featured/approved reviews for public display
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Fetch approved 5-star reviews for homepage testimonials
    const { data: reviews, error } = await (supabase as any)
      .from("product_reviews")
      .select(
        `
        id,
        user_name,
        user_avatar,
        rating,
        title,
        content,
        is_verified_purchase,
        created_at,
        products:product_id (
          name,
          slug
        )
      `
      )
      .eq("is_approved", true)
      .eq("is_featured", true)
      .eq("rating", 5) // Only show 5-star reviews
      .order("created_at", { ascending: false })
      .limit(12);

    if (error) throw error;

    // Transform for frontend
    const testimonials = (reviews || []).map(
      (review: {
        id: string;
        user_name: string;
        user_avatar: string | null;
        rating: number;
        title: string;
        content: string;
        is_verified_purchase: boolean;
        created_at: string;
        products: { name: string; slug: string } | null;
      }) => ({
        id: review.id,
        name: review.user_name,
        avatar: review.user_avatar,
        rating: review.rating,
        title: review.title,
        quote: review.content,
        isVerified: review.is_verified_purchase,
        productName: review.products?.name || `${siteConfig.name} Product`,
        productSlug: review.products?.slug || "",
        createdAt: review.created_at,
      })
    );

    return NextResponse.json({ testimonials });
  } catch (error) {
    console.error("Error fetching testimonials:", error);
    return NextResponse.json({ testimonials: [] });
  }
}
