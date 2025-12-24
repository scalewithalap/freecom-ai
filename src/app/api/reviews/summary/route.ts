/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "";

interface ReviewForSummary {
  rating: number;
  title: string;
  content: string;
  is_verified_purchase: boolean;
}

// GET /api/reviews/summary - Get AI-generated summary for a product
export async function GET(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const productId = url.searchParams.get("productId");

    if (!productId) {
      return NextResponse.json(
        { error: "productId is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Check for cached summary
    const { data: cachedSummary } = await (supabase as any)
      .from("review_summaries")
      .select("*")
      .eq("product_id", productId)
      .single();

    // If cache exists and is recent (within 24 hours), return it
    if (cachedSummary) {
      const cacheAge =
        Date.now() - new Date(cachedSummary.generated_at).getTime();
      const cacheMaxAge = 24 * 60 * 60 * 1000; // 24 hours

      if (cacheAge < cacheMaxAge) {
        return NextResponse.json({
          summary: cachedSummary.summary,
          highlights: cachedSummary.highlights,
          pros: cachedSummary.pros,
          cons: cachedSummary.cons,
          reviewCount: cachedSummary.review_count,
          cached: true,
        });
      }
    }

    // Fetch reviews for this product
    const { data: reviews, error } = await (supabase as any)
      .from("product_reviews")
      .select("rating, title, content, is_verified_purchase")
      .eq("product_id", productId)
      .eq("is_approved", true)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw error;

    if (!reviews || reviews.length < 3) {
      return NextResponse.json({
        error: "Not enough reviews for summary",
        reviewCount: reviews?.length || 0,
      });
    }

    // Generate summary using Gemini
    if (!GEMINI_API_KEY) {
      return NextResponse.json(
        { error: "AI service not configured" },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Prepare reviews for AI
    const reviewsText = reviews
      .map(
        (r: ReviewForSummary, i: number) =>
          `Review ${i + 1} (${r.rating}/5 stars${r.is_verified_purchase ? ", Verified Purchase" : ""}): "${r.title}" - ${r.content}`
      )
      .join("\n\n");

    const prompt = `Analyze the following customer reviews and provide:
1. A concise 2-3 sentence summary of the overall sentiment and common themes
2. 3-5 key highlights (short bullet points of what customers love)
3. Up to 3 pros (main advantages mentioned)
4. Up to 3 cons (main criticisms or areas for improvement mentioned, if any)

Be objective, professional, and highlight what makes this product valuable based on real customer feedback.

Reviews:
${reviewsText}

Respond in JSON format only:
{
  "summary": "...",
  "highlights": ["...", "..."],
  "pros": ["...", "..."],
  "cons": ["...", "..."]
}`;

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("Failed to parse AI response");
    }

    const aiResult = JSON.parse(jsonMatch[0]);

    // Cache the result
    await (supabase as any).from("review_summaries").upsert(
      {
        product_id: productId,
        summary: aiResult.summary,
        highlights: aiResult.highlights || [],
        pros: aiResult.pros || [],
        cons: aiResult.cons || [],
        review_count: reviews.length,
        generated_at: new Date().toISOString(),
      },
      {
        onConflict: "product_id",
      }
    );

    return NextResponse.json({
      summary: aiResult.summary,
      highlights: aiResult.highlights || [],
      pros: aiResult.pros || [],
      cons: aiResult.cons || [],
      reviewCount: reviews.length,
      cached: false,
    });
  } catch (error) {
    console.error("Error generating review summary:", error);
    return NextResponse.json(
      { error: "Failed to generate summary" },
      { status: 500 }
    );
  }
}

// POST /api/reviews/summary - Regenerate summary (admin only)
export async function POST(req: NextRequest) {
  try {
    const url = new URL(req.url);
    const productId = url.searchParams.get("productId");

    if (!productId) {
      return NextResponse.json(
        { error: "productId is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Delete cached summary to force regeneration
    await (supabase as any)
      .from("review_summaries")
      .delete()
      .eq("product_id", productId);

    // Call GET to regenerate
    const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
    const response = await fetch(
      `${baseUrl}/api/reviews/summary?productId=${productId}`
    );

    if (!response.ok) {
      return NextResponse.json(
        { error: "Failed to regenerate" },
        { status: 500 }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error("Error regenerating summary:", error);
    return NextResponse.json(
      { error: "Failed to regenerate" },
      { status: 500 }
    );
  }
}
