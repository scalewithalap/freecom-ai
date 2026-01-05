/**
 * Document Review/Analysis API
 * POST - Analyze contracts, pitches, and business documents using Gemini
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { consumeCredit, canUseFeature } from "@/lib/credits";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Document analysis prompts by type
const ANALYSIS_PROMPTS: Record<string, string> = {
  contract: `You are an expert contract analyst. Analyze this contract/agreement and provide:

1. **Overall Assessment**: Brief summary of what this contract is about
2. **Risk Score**: Rate 0-100 (100 = safest)
3. **Risk Level**: low/medium/high/critical
4. **Key Terms**: Summarize the most important terms
5. **Red Flags**: List any concerning clauses or missing protections
6. **Recommendations**: Specific suggestions for negotiation or protection

Focus on:
- Payment terms and conditions
- Liability and indemnification
- Termination clauses
- Intellectual property rights
- Non-compete/exclusivity
- Auto-renewal traps
- Hidden fees or penalties

Respond in JSON format with this structure:
{
  "summary": "Brief summary",
  "overallScore": 75,
  "riskLevel": "medium",
  "keyTerms": ["term 1", "term 2"],
  "flags": [{"type": "Warning", "severity": "high", "description": "...", "location": "Section X"}],
  "recommendations": ["recommendation 1", "recommendation 2"]
}`,

  pitch_deck: `You are an expert pitch deck analyst and investor advisor. Analyze this pitch deck and provide:

1. **Overall Assessment**: How compelling is this pitch?
2. **Score**: Rate 0-100 (100 = investor-ready)
3. **Risk Level**: low/medium/high based on gaps
4. **Strengths**: What works well
5. **Weaknesses**: What's missing or weak
6. **Recommendations**: Specific improvements

Evaluate:
- Problem/solution clarity
- Market opportunity
- Business model viability
- Team credibility
- Traction and metrics
- Ask and use of funds
- Story flow and persuasion

Respond in JSON format with this structure:
{
  "summary": "Brief assessment",
  "overallScore": 70,
  "riskLevel": "medium",
  "keyTerms": ["strength 1", "strength 2"],
  "flags": [{"type": "Gap", "severity": "medium", "description": "..."}],
  "recommendations": ["improvement 1", "improvement 2"]
}`,

  sales_page: `You are an expert conversion copywriter. Analyze this sales page and provide:

1. **Overall Assessment**: How effective is this sales page?
2. **Conversion Score**: Rate 0-100 (100 = highly optimized)
3. **Risk Level**: low/medium/high based on conversion barriers
4. **What Works**: Effective elements
5. **Issues**: Conversion killers or weak points
6. **Recommendations**: Specific copy improvements

Evaluate:
- Headline strength
- Value proposition clarity
- Social proof
- Objection handling
- Urgency/scarcity
- Call-to-action effectiveness
- Trust signals
- Mobile readability

Respond in JSON format with the same structure as above.`,

  proposal: `You are an expert business proposal analyst. Analyze this proposal and provide:

1. **Overall Assessment**: How professional and compelling is this proposal?
2. **Score**: Rate 0-100
3. **Risk Level**: based on clarity and completeness
4. **Strengths**: What's effective
5. **Weaknesses**: What's missing or unclear
6. **Recommendations**: Improvements for winning the deal

Evaluate:
- Problem understanding
- Solution clarity
- Pricing presentation
- Timeline realism
- Terms and conditions
- Professional presentation
- Differentiation

Respond in JSON format with the same structure as above.`,

  agreement: `You are an expert legal document analyst. Analyze this agreement and provide the same analysis as a contract, focusing on legal protections and obligations.

Respond in JSON format.`,

  other: `You are an expert business document analyst. Analyze this document and provide:

1. **Summary**: What is this document about?
2. **Score**: Overall quality rating 0-100
3. **Risk Level**: Any concerns?
4. **Key Points**: Main takeaways
5. **Issues**: Any problems or concerns
6. **Recommendations**: Suggestions for improvement

Respond in JSON format with the standard structure.`,
};

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { documentText, documentType, documentName } = body;

    if (!documentText) {
      return NextResponse.json(
        { error: "Document text is required" },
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

    // Check feature access (Pro/Elite only)
    const accessCheck = await canUseFeature(customer.id, "document_review");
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

    // Get the analysis prompt
    const systemPrompt =
      ANALYSIS_PROMPTS[documentType] || ANALYSIS_PROMPTS.other;

    // Build the full prompt
    const fullPrompt = `${systemPrompt}

DOCUMENT TO ANALYZE:
---
${documentText.slice(0, 15000)}
---

Provide your analysis in the specified JSON format.`;

    // Generate with Gemini
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite-preview-09-2025",
    });

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: fullPrompt }] }],
      generationConfig: {
        temperature: 0.3, // Lower temperature for more consistent analysis
        maxOutputTokens: 2048,
      },
    });

    const response = result.response;
    const generatedText = response.text();
    const latencyMs = Date.now() - startTime;

    // Parse the JSON response
    let analysis;
    try {
      // Extract JSON from the response (handle markdown code blocks)
      const jsonMatch = generatedText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        analysis = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON found in response");
      }
    } catch (parseError) {
      console.error("Failed to parse analysis JSON:", parseError);
      // Fallback to basic structure
      analysis = {
        summary: generatedText.slice(0, 500),
        overallScore: 50,
        riskLevel: "medium",
        keyTerms: [],
        flags: [],
        recommendations: [],
      };
    }

    // Consume credit ONLY after successful AI generation
    const consumeResult = await consumeCredit(
      customer.id,
      "document_review",
      1
    );
    if (!consumeResult.success) {
      // Log but don't fail - user already received the response
      console.error(
        "Credit consumption failed after successful generation:",
        consumeResult.errorMessage
      );
    }

    // Log the generation and store the review
    const { data: reviewRecord } = await (supabase as any)
      .from("ai_document_reviews")
      .insert({
        customer_id: customer.id,
        document_name: documentName || "Untitled Document",
        document_type: documentType || "other",
        extracted_text: documentText.slice(0, 50000),
        status: "completed",
        overall_score: analysis.overallScore,
        risk_level: analysis.riskLevel,
        analysis_result: analysis,
        flags: analysis.flags,
        recommendations: analysis.recommendations,
        processing_time_ms: latencyMs,
        credits_charged: 1,
      })
      .select()
      .single();

    // Also log to ai_generations
    await (supabase as any).from("ai_generations").insert({
      customer_id: customer.id,
      feature: "document_review",
      generation_type: documentType || "other",
      input_prompt: `Analyze ${documentType}: ${documentName}`,
      input_context: {
        documentType,
        documentName,
        textLength: documentText.length,
      },
      output_content: JSON.stringify(analysis),
      model_used: "gemini-2.5-flash-lite-preview-09-2025",
      credits_charged: 1,
      latency_ms: latencyMs,
    });

    return NextResponse.json({
      analysis,
      reviewId: reviewRecord?.id,
      creditsRemaining:
        consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 1,
      latencyMs,
    });
  } catch (error) {
    console.error("Error analyzing document:", error);
    return NextResponse.json(
      { error: "Failed to analyze document" },
      { status: 500 }
    );
  }
}
