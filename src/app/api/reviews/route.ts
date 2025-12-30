import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { validateLimit } from "@/lib/validation";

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
    const limit = validateLimit(url.searchParams.get("limit"), 50, 100);

    // New filter/sort params
    const sortBy = url.searchParams.get("sortBy") || "recent"; // recent, helpful, highest, lowest
    const rawRating = parseInt(url.searchParams.get("filterRating") || "0");
    const filterRating = rawRating >= 1 && rawRating <= 5 ? rawRating : 0;
    const verifiedOnly = url.searchParams.get("verifiedOnly") === "true";

    const supabase = createServerSupabaseClient();

    // Determine sort order
    let orderColumn = "created_at";
    let orderAscending = false;

    switch (sortBy) {
      case "helpful":
        orderColumn = "helpful_count";
        orderAscending = false;
        break;
      case "highest":
        orderColumn = "rating";
        orderAscending = false;
        break;
      case "lowest":
        orderColumn = "rating";
        orderAscending = true;
        break;
      default:
        orderColumn = "created_at";
        orderAscending = false;
    }

    let query = (supabase as any)
      .from("product_reviews")
      .select("*, products:product_id(name)")
      .order(orderColumn, { ascending: orderAscending });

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

    // Filter by rating
    if (filterRating >= 1 && filterRating <= 5) {
      query = query.eq("rating", filterRating);
    }

    // Filter by verified purchase
    if (verifiedOnly) {
      query = query.eq("is_verified_purchase", true);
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

    // Calculate aggregated stats - need to fetch all reviews for accurate stats
    let stats = null;
    if (productId || productIds) {
      // Fetch all reviews for stats (without filters)
      let statsQuery = (supabase as any)
        .from("product_reviews")
        .select("rating, is_verified_purchase")
        .eq("is_approved", true);

      if (productId) {
        statsQuery = statsQuery.eq("product_id", productId);
      }
      if (productIds) {
        const ids = productIds.split(",").map((id) => id.trim());
        statsQuery = statsQuery.in("product_id", ids);
      }

      const { data: allReviews } = await statsQuery;
      const total = allReviews?.length || 0;
      const avgRating =
        total > 0
          ? allReviews.reduce(
              (sum: number, r: { rating: number }) => sum + r.rating,
              0
            ) / total
          : 0;

      stats = {
        averageRating: Math.round(avgRating * 10) / 10,
        totalReviews: total,
        ratingDistribution: {
          5:
            allReviews?.filter((r: { rating: number }) => r.rating === 5)
              .length || 0,
          4:
            allReviews?.filter((r: { rating: number }) => r.rating === 4)
              .length || 0,
          3:
            allReviews?.filter((r: { rating: number }) => r.rating === 3)
              .length || 0,
          2:
            allReviews?.filter((r: { rating: number }) => r.rating === 2)
              .length || 0,
          1:
            allReviews?.filter((r: { rating: number }) => r.rating === 1)
              .length || 0,
        },
        verifiedCount:
          allReviews?.filter(
            (r: { is_verified_purchase: boolean }) => r.is_verified_purchase
          ).length || 0,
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

    const { data: customer, error: customerError } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer || customerError) {
      return NextResponse.json(
        { error: "You must purchase this product before reviewing" },
        { status: 403 }
      );
    }

    // Verify the user has purchased this product

    const { data: purchase, error: purchaseError } = await (supabase as any)
      .from("purchases")
      .select("id")
      .eq("customer_id", customer.id)
      .eq("product_id", productId)
      .single();

    if (purchaseError || !purchase) {
      return NextResponse.json(
        { error: "You must purchase this product before reviewing" },
        { status: 403 }
      );
    }

    // Check if user already reviewed this product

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

    // ========================================================================
    // REVIEW GAMIFICATION - Generate 10% discount reward for verified review
    // ========================================================================
    let rewardCode: string | null = null;
    let rewardExpiresAt: string | null = null;

    try {
      // Generate unique discount code
      const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Exclude confusing chars
      let code = "REVIEW-";
      for (let i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }

      // Calculate expiration (90 days from now)
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 90);

      // Create the review reward
      const { data: reward, error: rewardError } = await (supabase as any)
        .from("review_rewards")
        .insert({
          customer_id: customer.id,
          review_id: review.id,
          product_id: productId,
          discount_code: code,
          discount_percent: 10,
          expires_at: expiresAt.toISOString(),
        })
        .select("discount_code, discount_percent, expires_at")
        .single();

      if (!rewardError && reward) {
        rewardCode = reward.discount_code;
        rewardExpiresAt = reward.expires_at;
      }
    } catch (rewardErr) {
      // Non-critical - log but don't fail the review
      console.error("Error creating review reward:", rewardErr);
    }

    return NextResponse.json(
      {
        review,
        reward: rewardCode
          ? {
              code: rewardCode,
              discountPercent: 10,
              expiresAt: rewardExpiresAt,
              message:
                "Thank you for your review! Use this code for 10% off your next purchase.",
            }
          : null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating review:", error);
    return NextResponse.json(
      { error: "Failed to create review" },
      { status: 500 }
    );
  }
}
