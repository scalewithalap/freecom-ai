import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth, currentUser } from "@clerk/nextjs/server";

interface ReviewBody {
  productId: string;
  rating: number;
  title: string;
  content: string;
}

// GET /api/reviews - Get reviews for a product (public)
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const productId = url.searchParams.get("productId");
    const productIds = url.searchParams.get("productIds"); // Comma-separated list for bundles
    const userId = url.searchParams.get("userId");
    const featured = url.searchParams.get("featured") === "true";
    const limit = parseInt(url.searchParams.get("limit") || "10");

    const supabase = createServerSupabaseClient();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let query = (supabase as any)
      .from("product_reviews")
      .select("*, products:product_id(name)")
      .order("created_at", { ascending: false });

    // If fetching by userId, get all reviews by that user (including unapproved)
    if (userId) {
      query = query.eq("user_id", userId);
    } else {
      // For public queries, only show approved reviews
      query = query.eq("is_approved", true);
    }

    if (productId) {
      query = query.eq("product_id", productId);
    }

    // Handle multiple product IDs (for bundles)
    if (productIds) {
      const ids = productIds.split(",").map((id) => id.trim());
      query = query.in("product_id", ids);
    }

    if (featured) {
      query = query.eq("is_featured", true);
    }

    query = query.limit(limit);

    const { data: rawReviews, error } = await query;

    if (error) throw error;

    // Transform reviews to include product_name at top level
    const reviews =
      rawReviews?.map(
        (r: { products?: { name?: string }; [key: string]: unknown }) => ({
          ...r,
          product_name: r.products?.name || null,
          products: undefined, // Remove the nested object
        })
      ) || [];

    // Calculate aggregated stats if productId provided
    let stats = null;
    if ((productId || productIds) && reviews) {
      const total = reviews.length;
      const avgRating =
        total > 0
          ? reviews.reduce(
              (sum: number, r: { rating: number }) => sum + r.rating,
              0
            ) / total
          : 0;

      stats = {
        averageRating: Math.round(avgRating * 10) / 10,
        totalReviews: total,
        ratingDistribution: {
          5: reviews.filter((r: { rating: number }) => r.rating === 5).length,
          4: reviews.filter((r: { rating: number }) => r.rating === 4).length,
          3: reviews.filter((r: { rating: number }) => r.rating === 3).length,
          2: reviews.filter((r: { rating: number }) => r.rating === 2).length,
          1: reviews.filter((r: { rating: number }) => r.rating === 1).length,
        },
      };
    }

    return NextResponse.json({ reviews, stats });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json(
      { error: "Failed to fetch reviews" },
      { status: 500 }
    );
  }
}

// POST /api/reviews - Submit a new review (requires auth + purchase verification)
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }

    const user = await currentUser();
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 401 });
    }

    const body: ReviewBody = await req.json();
    const { productId, rating, title, content } = body;

    // Validate inputs
    if (!productId || !rating || !title || !content) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json(
        { error: "Rating must be between 1 and 5" },
        { status: 400 }
      );
    }

    if (title.length > 200) {
      return NextResponse.json({ error: "Title too long" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient();

    // First, get the customer ID for this user
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: customer, error: customerError } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    console.log("Review debug - userId:", userId);
    console.log("Review debug - productId:", productId);
    console.log("Review debug - customer:", customer);
    console.log("Review debug - customerError:", customerError);

    if (!customer) {
      console.log("Review debug - No customer found for userId:", userId);
      return NextResponse.json(
        { error: "You must purchase this product before reviewing" },
        { status: 403 }
      );
    }

    // Verify the user has purchased this product
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: purchase, error: purchaseError } = await (supabase as any)
      .from("purchases")
      .select("id")
      .eq("customer_id", customer.id)
      .eq("product_id", productId)
      .single();

    console.log("Review debug - purchase:", purchase);
    console.log("Review debug - purchaseError:", purchaseError);

    if (purchaseError || !purchase) {
      return NextResponse.json(
        { error: "You must purchase this product before reviewing" },
        { status: 403 }
      );
    }

    // Check if user already reviewed this product
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: existingReview } = await (supabase as any)
      .from("product_reviews")
      .select("id")
      .eq("product_id", productId)
      .eq("user_id", userId)
      .single();

    if (existingReview) {
      return NextResponse.json(
        { error: "You have already reviewed this product" },
        { status: 409 }
      );
    }

    // Create the review
    const userName = user.firstName
      ? `${user.firstName} ${user.lastName || ""}`.trim()
      : user.emailAddresses[0]?.emailAddress?.split("@")[0] || "Anonymous";

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: review, error: insertError } = await (supabase as any)
      .from("product_reviews")
      .insert({
        product_id: productId,
        user_id: userId,
        user_name: userName,
        user_avatar: user.imageUrl || null,
        rating,
        title,
        content,
        is_verified_purchase: true,
        is_approved: true, // Auto-approve for now
        is_featured: false,
      })
      .select()
      .single();

    if (insertError) {
      console.error("Insert error:", insertError);
      throw insertError;
    }

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json(
      { error: "Failed to create review" },
      { status: 500 }
    );
  }
}
