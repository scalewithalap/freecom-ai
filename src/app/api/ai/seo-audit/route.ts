/**
 * AI SEO Audit API
 * POST - Run a comprehensive SEO audit using Serper.dev for SERP data + Gemini for analysis
 * GET - Retrieve audit history
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { consumeCredit, canUseFeature } from "@/lib/credits";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Serper.dev API for SERP data
const SERPER_API_KEY = process.env.SERPER_API_KEY || "";
const SERPER_API_URL = "https://google.serper.dev/search";

interface SerpResult {
  organic: Array<{
    title: string;
    link: string;
    snippet: string;
    position: number;
  }>;
  relatedSearches?: Array<{ query: string }>;
  peopleAlsoAsk?: Array<{ question: string; snippet: string }>;
  searchParameters?: { q: string };
}

// Fetch SERP data from Serper.dev
async function fetchSerpData(
  query: string,
  location: string = "us"
): Promise<SerpResult | null> {
  if (!SERPER_API_KEY) {
    console.warn("SERPER_API_KEY not configured");
    return null;
  }

  try {
    const response = await fetch(SERPER_API_URL, {
      method: "POST",
      headers: {
        "X-API-KEY": SERPER_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        q: query,
        gl: location,
        num: 10,
      }),
    });

    if (!response.ok) {
      console.error("Serper API error:", response.status);
      return null;
    }

    return await response.json();
  } catch (error) {
    console.error("Error fetching SERP data:", error);
    return null;
  }
}

// Analyze URL with Gemini
async function analyzeWithAI(
  targetUrl: string,
  serpData: SerpResult | null,
  competitorUrls: string[]
): Promise<any> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

  const prompt = `You are an expert SEO analyst. Analyze the following website and provide a comprehensive SEO audit report.

Target URL: ${targetUrl}
${competitorUrls.length > 0 ? `Competitor URLs: ${competitorUrls.join(", ")}` : ""}

${
  serpData
    ? `
SERP Data for related keywords:
- Top 10 organic results: ${JSON.stringify(serpData.organic?.slice(0, 5))}
- Related searches: ${JSON.stringify(serpData.relatedSearches?.slice(0, 5))}
- People also ask: ${JSON.stringify(serpData.peopleAlsoAsk?.slice(0, 3))}
`
    : ""
}

Provide a detailed SEO analysis in the following JSON format:
{
  "overallScore": 0-100,
  "technicalScore": 0-100,
  "contentScore": 0-100,
  "keywordScore": 0-100,
  "technicalIssues": [
    {"severity": "critical|warning|info", "issue": "description", "recommendation": "how to fix"}
  ],
  "contentRecommendations": [
    {"priority": "high|medium|low", "recommendation": "specific suggestion", "impact": "expected impact"}
  ],
  "keywordOpportunities": [
    {"keyword": "keyword phrase", "difficulty": "low|medium|high", "relevance": "high|medium", "volume": "high|medium|low"}
  ],
  "competitorInsights": [
    {"competitor": "url", "strength": "what they do well", "weakness": "where you can beat them"}
  ],
  "quickWins": [
    {"action": "specific action", "effort": "low|medium", "impact": "high|medium|low"}
  ],
  "summary": "2-3 sentence executive summary"
}

Be specific and actionable in your recommendations. Focus on practical improvements that will have real SEO impact.`;

  try {
    const result = await model.generateContent(prompt);
    const responseText = result.response.text();

    // Extract JSON from response
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return null;
  } catch (error) {
    console.error("Error analyzing with AI:", error);
    return null;
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      targetUrl,
      competitorUrls = [],
      auditType = "full",
      keywords = [],
    } = body;

    if (!targetUrl) {
      return NextResponse.json(
        { error: "Target URL is required" },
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
    const accessCheck = await canUseFeature(customer.id, "growth_engine");
    if (!accessCheck.allowed) {
      const isTierIssue = accessCheck.reason?.includes("requires");
      return NextResponse.json(
        {
          error: accessCheck.reason,
          code: isTierIssue ? "TIER_ACCESS_DENIED" : "INSUFFICIENT_CREDITS",
          creditsAvailable: accessCheck.creditsAvailable,
          creditsNeeded: 5,
          needsUpgrade: true,
        },
        { status: 403 }
      );
    }

    // Extract domain and potential keywords from URL
    const urlObj = new URL(targetUrl);
    const domain = urlObj.hostname.replace("www.", "");
    const searchKeywords = keywords.length > 0 ? keywords : [domain];

    // Create audit record (status: processing)
    const { data: audit, error: auditError } = await (supabase as any)
      .from("ai_seo_audits")
      .insert({
        customer_id: customer.id,
        target_url: targetUrl,
        competitor_urls: competitorUrls,
        audit_type: auditType,
        status: "processing",
      })
      .select()
      .single();

    if (auditError) {
      console.error("Error creating audit:", auditError);
      return NextResponse.json(
        { error: "Failed to create audit" },
        { status: 500 }
      );
    }

    try {
      // Fetch SERP data for the domain/keywords
      const serpData = await fetchSerpData(searchKeywords[0]);

      // Analyze with AI
      const analysis = await analyzeWithAI(targetUrl, serpData, competitorUrls);

      if (!analysis) {
        // Update audit status to failed
        await (supabase as any)
          .from("ai_seo_audits")
          .update({
            status: "failed",
            error_message: "Failed to analyze website. Please try again.",
          })
          .eq("id", audit.id);

        return NextResponse.json(
          { error: "Failed to analyze website" },
          { status: 500 }
        );
      }

      const latencyMs = Date.now() - startTime;

      // Consume credits ONLY after successful analysis
      const consumeResult = await consumeCredit(
        customer.id,
        "growth_engine",
        5
      );
      if (!consumeResult.success) {
        console.error(
          "Credit consumption failed after successful analysis:",
          consumeResult.errorMessage
        );
      }

      // Update audit with results
      await (supabase as any)
        .from("ai_seo_audits")
        .update({
          overall_score: analysis.overallScore,
          technical_score: analysis.technicalScore,
          content_score: analysis.contentScore,
          keyword_score: analysis.keywordScore,
          serp_data: serpData || {},
          technical_issues: analysis.technicalIssues || [],
          content_recommendations: analysis.contentRecommendations || [],
          keyword_opportunities: analysis.keywordOpportunities || [],
          competitor_analysis: {
            insights: analysis.competitorInsights || [],
            quickWins: analysis.quickWins || [],
          },
          full_report: analysis,
          status: "completed",
          credits_charged: 5,
          latency_ms: latencyMs,
          completed_at: new Date().toISOString(),
        })
        .eq("id", audit.id);

      return NextResponse.json({
        auditId: audit.id,
        status: "completed",
        overallScore: analysis.overallScore,
        technicalScore: analysis.technicalScore,
        contentScore: analysis.contentScore,
        keywordScore: analysis.keywordScore,
        summary: analysis.summary,
        quickWins: analysis.quickWins?.slice(0, 3) || [],
        creditsRemaining:
          consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 5,
        latencyMs,
      });
    } catch (analysisError: any) {
      console.error("Analysis error:", analysisError);

      // Update audit status to failed
      await (supabase as any)
        .from("ai_seo_audits")
        .update({
          status: "failed",
          error_message: analysisError.message || "Analysis failed",
        })
        .eq("id", audit.id);

      return NextResponse.json(
        { error: "SEO analysis failed. Please try again." },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in SEO audit:", error);
    return NextResponse.json(
      { error: "Failed to process SEO audit request" },
      { status: 500 }
    );
  }
}

// GET - Retrieve audit history or specific audit
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const auditId = searchParams.get("auditId");
    const limit = parseInt(searchParams.get("limit") || "20");

    const supabase = createServerSupabaseClient();

    // Get customer ID
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({ audits: [], total: 0 });
    }

    if (auditId) {
      // Get specific audit
      const { data: audit } = await (supabase as any)
        .from("ai_seo_audits")
        .select("*")
        .eq("id", auditId)
        .eq("customer_id", customer.id)
        .single();

      return NextResponse.json({ audit });
    }

    // Fetch all audits
    const { data: audits, count } = await (supabase as any)
      .from("ai_seo_audits")
      .select("*", { count: "exact" })
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .range(0, limit - 1);

    return NextResponse.json({
      audits: audits || [],
      total: count || 0,
    });
  } catch (error) {
    console.error("Error fetching audits:", error);
    return NextResponse.json(
      { error: "Failed to fetch audits" },
      { status: 500 }
    );
  }
}
