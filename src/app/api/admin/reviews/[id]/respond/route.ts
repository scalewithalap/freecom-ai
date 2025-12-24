/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/admin/reviews/[id]/respond - Add admin response to a review
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get user info for admin check
    const user = await currentUser();
    const userEmail = user?.emailAddresses[0]?.emailAddress;
    const ADMIN_EMAILS = ["scalewithalap@gmail.com"];

    if (!userEmail || !ADMIN_EMAILS.includes(userEmail)) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id: reviewId } = await params;
    const body = await req.json();
    const { response } = body;

    if (!response || typeof response !== "string") {
      return NextResponse.json(
        { error: "Response text is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Update the review with admin response
    const { data: review, error } = await (supabase as any)
      .from("product_reviews")
      .update({
        admin_response: response.trim(),
        admin_response_date: new Date().toISOString(),
        admin_response_by: userId,
      })
      .eq("id", reviewId)
      .select()
      .single();

    if (error) throw error;

    // Create notification for the review author
    await (supabase as any).from("notifications").insert({
      user_id: review.user_id,
      type: "review_reply",
      title: "Response to Your Review",
      message: `Zero Headache team responded to your review: "${response.slice(0, 100)}${response.length > 100 ? "..." : ""}"`,
      link: `/products/${review.product_id}#reviews`,
    });

    return NextResponse.json({ review });
  } catch (error) {
    console.error("Error adding admin response:", error);
    return NextResponse.json(
      { error: "Failed to add response" },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/reviews/[id]/respond - Remove admin response
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const user = await currentUser();
    const userEmail = user?.emailAddresses[0]?.emailAddress;
    const ADMIN_EMAILS = ["scalewithalap@gmail.com"];

    if (!userEmail || !ADMIN_EMAILS.includes(userEmail)) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      );
    }

    const { id: reviewId } = await params;
    const supabase = createServerSupabaseClient();

    const { error } = await (supabase as any)
      .from("product_reviews")
      .update({
        admin_response: null,
        admin_response_date: null,
        admin_response_by: null,
      })
      .eq("id", reviewId);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing admin response:", error);
    return NextResponse.json(
      { error: "Failed to remove response" },
      { status: 500 }
    );
  }
}
