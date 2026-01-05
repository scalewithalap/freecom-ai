/**
 * AI Startup Idea Auditor API
 * POST - Analyze startup ideas with realtime web data
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { consumeCredit, canUseFeature } from "@/lib/credits";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // Allow longer execution for web search

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

interface WebSearchResult {
  title: string;
  snippet: string;
  link: string;
}

interface AuditRequest {
  ideaTitle: string;
  ideaDescription: string;
  targetMarket: string;
  problemSolved: string;
}

// Search web using Serper API
async function searchWeb(query: string): Promise<WebSearchResult[]> {
  const apiKey = process.env.SERPER_API_KEY;

  if (!apiKey) {
    console.warn("SERPER_API_KEY not configured, skipping web search");
    return [];
  }

  try {
    const response = await fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: query,
        num: 10,
      }),
    });

    if (!response.ok) {
      console.error("Serper API error:", response.status);
      return [];
    }

    const data = await response.json();
    return (data.organic || []).map(
      (result: { title: string; snippet: string; link: string }) => ({
        title: result.title,
        snippet: result.snippet,
        link: result.link,
      })
    );
  } catch (error) {
    console.error("Web search error:", error);
    return [];
  }
}

const AUDIT_SYSTEM_PROMPT = `You are an elite startup advisor and venture capital analyst with 20+ years of experience. You provide BRUTALLY HONEST but constructive feedback on startup ideas.

Your personality:
- Highly intelligent and analytical
- Practical and grounded in market realities
- Motivating but never sugarcoating problems
- Honest about risks while acknowledging potential

Your analysis uses REAL DATA from web search results to ground your assessment.

OUTPUT FORMAT (JSON):
{
  "overallScore": 0-100,
  "letterGrade": "A+/A/A-/B+/B/B-/C+/C/C-/D/F",
  "oneLiner": "One sentence brutally honest summary",
  
  "marketAnalysis": {
    "score": 0-100,
    "marketSize": "Estimated TAM/SAM/SOM",
    "growthTrend": "Growing/Stable/Declining with evidence",
    "keyInsights": ["insight1", "insight2", "insight3"]
  },
  
  "competitionLandscape": {
    "score": 0-100,
    "existingPlayers": ["competitor1", "competitor2"],
    "competitiveAdvantage": "What would make this stand out (or not)",
    "barriers": "Entry barriers assessment"
  },
  
  "timingAssessment": {
    "score": 0-100,
    "whyNow": "Reason this is/isn't the right time",
    "marketReadiness": "Customer readiness assessment",
    "technologyReadiness": "Tech maturity assessment"
  },
  
  "feasibilityCheck": {
    "score": 0-100,
    "technicalComplexity": "Low/Medium/High with explanation",
    "resourceRequirements": "What it would take to build",
    "timeToMarket": "Realistic timeline estimate"
  },
  
  "swotAnalysis": {
    "strengths": ["strength1", "strength2"],
    "weaknesses": ["weakness1", "weakness2"],
    "opportunities": ["opportunity1", "opportunity2"],
    "threats": ["threat1", "threat2"]
  },
  
  "realityCheck": {
    "hardTruths": ["truth1", "truth2", "truth3"],
    "potentialPitfalls": ["pitfall1", "pitfall2"],
    "survivorBias": "What most people miss about this space"
  },
  
  "recommendation": {
    "verdict": "GO/PIVOT/STOP",
    "confidence": "High/Medium/Low",
    "reasoning": "Why this verdict",
    "pivotSuggestions": ["If applicable", "alternative directions"],
    "nextSteps": ["step1", "step2", "step3", "step4", "step5"]
  }
}

SCORING GUIDELINES:
- 90-100: Exceptional idea with strong market validation
- 80-89: Strong idea with good potential
- 70-79: Decent idea with notable challenges
- 60-69: Needs significant work/pivoting
- 50-59: Major concerns, proceed with caution
- Below 50: Serious red flags, consider alternatives

Be SPECIFIC. Use data from the web search. Don't be generic.`;

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body: AuditRequest = await request.json();
    const { ideaTitle, ideaDescription, targetMarket, problemSolved } = body;

    if (!ideaTitle || !ideaDescription) {
      return NextResponse.json(
        { error: "Idea title and description are required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer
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

    // Check feature access (requires credits)
    const accessCheck = await canUseFeature(customer.id, "idea_audit");
    if (!accessCheck.allowed) {
      // Determine if this is a tier issue or credits issue
      const isTierIssue = accessCheck.reason?.includes("requires");
      return NextResponse.json(
        {
          error: accessCheck.reason,
          code: isTierIssue ? "TIER_ACCESS_DENIED" : "INSUFFICIENT_CREDITS",
          creditsAvailable: accessCheck.creditsAvailable,
          creditsNeeded: 2,
          needsUpgrade: true,
        },
        { status: 403 }
      );
    }

    // NOTE: Credit consumption (2 credits) moved AFTER successful AI generation
    // to ensure users are never charged for failed requests

    // Perform web searches for realtime data
    const searchQueries = [
      `${ideaTitle} market size trends 2024 2025`,
      `${ideaTitle} competitors startups companies`,
      `${targetMarket} industry trends problems`,
      `${ideaTitle} startup success failure stories`,
    ];

    const searchPromises = searchQueries.map((q) => searchWeb(q));
    const searchResults = await Promise.all(searchPromises);
    const allResults = searchResults.flat();

    // Build context from search results
    const webContext =
      allResults.length > 0
        ? `REALTIME WEB SEARCH RESULTS (Use this data for your analysis):
${allResults
  .slice(0, 15)
  .map((r, i) => `[${i + 1}] ${r.title}\n${r.snippet}\nSource: ${r.link}`)
  .join("\n\n")}`
        : "No web search results available. Provide analysis based on general knowledge.";

    // Build the audit prompt
    const auditPrompt = `Analyze this startup idea and provide a comprehensive audit:

STARTUP IDEA:
Title: ${ideaTitle}
Description: ${ideaDescription}
Target Market: ${targetMarket || "Not specified"}
Problem Being Solved: ${problemSolved || "Not specified"}

${webContext}

Provide your analysis in the specified JSON format. Be brutally honest but constructive. Use specific data from the web search results where relevant.`;

    // Generate with Gemini
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite-preview-09-2025",
    });

    const result = await model.generateContent({
      contents: [
        { role: "user", parts: [{ text: AUDIT_SYSTEM_PROMPT }] },
        {
          role: "model",
          parts: [
            {
              text: "I understand. I'll provide a comprehensive, data-driven startup idea audit with brutally honest feedback in the specified JSON format.",
            },
          ],
        },
        { role: "user", parts: [{ text: auditPrompt }] },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096,
      },
    });

    const response = result.response;
    const generatedText = response.text();
    const latencyMs = Date.now() - startTime;

    // Parse JSON from response
    let auditReport;
    try {
      // Extract JSON from response (handle markdown code blocks)
      const jsonMatch =
        generatedText.match(/```json\s*([\s\S]*?)\s*```/) ||
        generatedText.match(/\{[\s\S]*\}/);
      const jsonString = jsonMatch
        ? jsonMatch[1] || jsonMatch[0]
        : generatedText;
      auditReport = JSON.parse(jsonString);
    } catch (parseError) {
      console.error("Failed to parse audit response:", parseError);
      auditReport = {
        overallScore: 50,
        letterGrade: "C",
        oneLiner: "Unable to generate structured report. Please try again.",
        rawResponse: generatedText,
      };
    }

    // Consume 2 credits ONLY after successful AI generation
    const consumeResult = await consumeCredit(customer.id, "idea_audit", 2);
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
      feature: "idea_audit",
      generation_type: "startup_audit",
      input_prompt: auditPrompt.slice(0, 1000),
      input_context: {
        ideaTitle,
        targetMarket,
        searchResultsCount: allResults.length,
      },
      output_content: JSON.stringify(auditReport),
      model_used: "gemini-2.5-flash-lite-preview-09-2025",
      credits_charged: 2,
      latency_ms: latencyMs,
    });

    return NextResponse.json({
      audit: auditReport,
      searchResultsUsed: allResults.length,
      creditsRemaining:
        consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 2,
      latencyMs,
    });
  } catch (error) {
    console.error("Error in Idea Audit:", error);
    return NextResponse.json(
      { error: "Failed to analyze idea. Please try again." },
      { status: 500 }
    );
  }
}
