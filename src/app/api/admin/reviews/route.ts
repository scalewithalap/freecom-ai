import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth } from "@clerk/nextjs/server";

// GET /api/admin/reviews - Get all reviews with product info
export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabase = createServerSupabaseClient();

    // Get all reviews (including unapproved)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: reviews, error } = await (supabase as any)
      .from("product_reviews")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Get product names for each review
    const reviewsWithProducts = await Promise.all(
      (reviews || []).map(async (review: Record<string, unknown>) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { data: product } = await (supabase as any)
          .from("products")
          .select("name")
          .eq("id", review.product_id)
          .single();

        return {
          ...review,
          product_name: product?.name || "Unknown Product",
        };
      })
    );

    return NextResponse.json({ reviews: reviewsWithProducts });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json(
      { error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}
