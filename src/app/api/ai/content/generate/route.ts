/**
 * AI Content Generation API
 * POST - Generate marketing content using Gemini
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { consumeCredit, canUseFeature } from "@/lib/credits";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Content type prompts
const CONTENT_PROMPTS: Record<string, string> = {
  social_post: `You are an expert social media marketer. Create an engaging social media post that:
- Hooks attention in the first line
- Uses appropriate emojis
- Includes a clear call-to-action
- Is optimized for engagement`,

  email_subject: `You are an email marketing expert. Create 5 compelling email subject lines that:
- Are under 50 characters
- Create curiosity or urgency
- Avoid spam trigger words
- Would achieve high open rates`,

  email_body: `You are an expert email copywriter. Write a compelling email that:
- Opens with a strong hook
- Addresses the reader's pain points
- Presents a clear value proposition
- Ends with a compelling call-to-action`,

  product_description: `You are an expert e-commerce copywriter. Write a compelling product description that:
- Leads with benefits, not features
- Uses sensory and emotional language
- Addresses customer objections
- Includes a clear value proposition`,

  blog_intro: `You are a professional content writer. Write an engaging blog introduction that:
- Hooks the reader immediately
- Establishes the problem or topic
- Previews the value they'll get
- Makes them want to keep reading`,

  ad_copy: `You are an expert advertising copywriter. Create compelling ad copy that:
- Grabs attention instantly
- Speaks to the target audience's desires
- Highlights unique benefits
- Has a strong call-to-action`,

  tagline: `You are a creative branding expert. Create 5 memorable taglines/slogans that:
- Are short and punchy (under 8 words)
- Are memorable and unique
- Capture the brand essence
- Could work across all marketing materials`,

  cta: `You are a conversion optimization expert. Create 5 compelling call-to-action phrases that:
- Create urgency or excitement
- Are action-oriented
- Feel low-commitment
- Would drive high click-through rates`,
};

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { topic, contentType, tone, additionalContext } = body;

    if (!topic || !contentType) {
      return NextResponse.json(
        { error: "Topic and content type are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer ID
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json(
        { error: "Customer not found" },
        { status: 404 }
      );
    }

    // Check feature access and credits
    const accessCheck = await canUseFeature(customer.id, "content_studio");
    if (!accessCheck.allowed) {
      // Determine if this is a tier issue or credits issue
      const isTierIssue = accessCheck.reason?.includes("requires");
      return NextResponse.json(
        {
          error: accessCheck.reason,
          code: isTierIssue ? "TIER_ACCESS_DENIED" : "INSUFFICIENT_CREDITS",
          creditsAvailable: accessCheck.creditsAvailable,
          creditsNeeded: 1,
          needsUpgrade: true,
        },
        { status: 403 }
      );
    }

    // NOTE: Credit consumption moved AFTER successful AI generation
    // to ensure users are never charged for failed requests

    // Build the prompt
    const systemPrompt =
      CONTENT_PROMPTS[contentType] || CONTENT_PROMPTS.social_post;
    const userPrompt = `
Topic/Product: ${topic}
Tone: ${tone || "Professional"}
${additionalContext ? `Additional Context: ${additionalContext}` : ""}

Please generate the content now.`;

    // Generate with Gemini
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite-preview-09-2025",
    });

    const result = await model.generateContent({
      contents: [
        { role: "user", parts: [{ text: systemPrompt + "\n\n" + userPrompt }] },
      ],
      generationConfig: {
        temperature: 0.8,
        maxOutputTokens: 1024,
      },
    });

    const response = result.response;
    const generatedContent = response.text();
    const latencyMs = Date.now() - startTime;

    // Consume credit ONLY after successful AI generation
    const consumeResult = await consumeCredit(customer.id, "content_studio", 1);
    if (!consumeResult.success) {
      // Log but don't fail - user already received the response
      console.error(
        "Credit consumption failed after successful generation:",
        consumeResult.errorMessage
      );
    }

    // Log the generation
    await (supabase as any).from("ai_generations").insert({
      customer_id: customer.id,
      feature: "content_studio",
      generation_type: contentType,
      input_prompt: userPrompt,
      input_context: { topic, contentType, tone, additionalContext },
      output_content: generatedContent,
      model_used: "gemini-2.5-flash-lite-preview-09-2025",
      credits_charged: 1,
      latency_ms: latencyMs,
    });

    return NextResponse.json({
      content: generatedContent,
      creditsRemaining:
        consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 1,
      latencyMs,
    });
  } catch (error) {
    console.error("Error generating content:", error);
    return NextResponse.json(
      { error: "Failed to generate content" },
      { status: 500 }
    );
  }
}
