/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// POST /api/reviews/[id]/vote - Cast or update a vote
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: reviewId } = await params;
    const body = await req.json();
    const { voteType } = body;

    if (!voteType || !["helpful", "not_helpful"].includes(voteType)) {
      return NextResponse.json(
        { error: "voteType must be 'helpful' or 'not_helpful'" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check if user already voted
    const { data: existingVote } = await (supabase as any)
      .from("review_votes")
      .select("id, vote_type")
      .eq("review_id", reviewId)
      .eq("user_id", userId)
      .single();

    if (existingVote) {
      if (existingVote.vote_type === voteType) {
        // Same vote - remove it (toggle off)
        await (supabase as any)
          .from("review_votes")
          .delete()
          .eq("id", existingVote.id);

        // Update counts
        const field =
          voteType === "helpful" ? "helpful_count" : "not_helpful_count";
        await (supabase as any).rpc("decrement_review_count", {
          review_id: reviewId,
          field_name: field,
        });

        return NextResponse.json({ action: "removed", voteType: null });
      } else {
        // Different vote - update it
        await (supabase as any)
          .from("review_votes")
          .update({ vote_type: voteType })
          .eq("id", existingVote.id);

        // Update counts (increment new, decrement old)
        const oldField =
          existingVote.vote_type === "helpful"
            ? "helpful_count"
            : "not_helpful_count";
        const newField =
          voteType === "helpful" ? "helpful_count" : "not_helpful_count";

        await (supabase as any).rpc("decrement_review_count", {
          review_id: reviewId,
          field_name: oldField,
        });
        await (supabase as any).rpc("increment_review_count", {
          review_id: reviewId,
          field_name: newField,
        });

        return NextResponse.json({ action: "changed", voteType });
      }
    }

    // New vote
    const { error: insertError } = await (supabase as any)
      .from("review_votes")
      .insert({
        review_id: reviewId,
        user_id: userId,
        vote_type: voteType,
      });

    if (insertError) throw insertError;

    // Update count
    const field =
      voteType === "helpful" ? "helpful_count" : "not_helpful_count";
    await (supabase as any).rpc("increment_review_count", {
      review_id: reviewId,
      field_name: field,
    });

    return NextResponse.json({ action: "added", voteType });
  } catch (error) {
    console.error("Error voting on review:", error);
    return NextResponse.json(
      { error: "Failed to vote on review" },
      { status: 500 }
    );
  }
}

// DELETE /api/reviews/[id]/vote - Remove vote
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id: reviewId } = await params;
    const supabase = createServerSupabaseClient();

    // Get existing vote
    const { data: existingVote } = await (supabase as any)
      .from("review_votes")
      .select("id, vote_type")
      .eq("review_id", reviewId)
      .eq("user_id", userId)
      .single();

    if (!existingVote) {
      return NextResponse.json({ error: "No vote found" }, { status: 404 });
    }

    // Delete vote
    await (supabase as any)
      .from("review_votes")
      .delete()
      .eq("id", existingVote.id);

    // Update count
    const field =
      existingVote.vote_type === "helpful"
        ? "helpful_count"
        : "not_helpful_count";
    await (supabase as any).rpc("decrement_review_count", {
      review_id: reviewId,
      field_name: field,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error removing vote:", error);
    return NextResponse.json(
      { error: "Failed to remove vote" },
      { status: 500 }
    );
  }
}

// GET /api/reviews/[id]/vote - Get user's vote
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ voteType: null });
    }

    const { id: reviewId } = await params;
    const supabase = createServerSupabaseClient();

    const { data: vote } = await (supabase as any)
      .from("review_votes")
      .select("vote_type")
      .eq("review_id", reviewId)
      .eq("user_id", userId)
      .single();

    return NextResponse.json({ voteType: vote?.vote_type || null });
  } catch (error) {
    console.error("Error fetching vote:", error);
    return NextResponse.json({ voteType: null });
  }
}
