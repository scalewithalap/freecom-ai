/**
 * Business Brain Chat API
 * POST - Chat with AI business advisor using Gemini
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { consumeCredit, canUseFeature } from "@/lib/credits";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const SYSTEM_PROMPT = `You are an expert business advisor called "Business Brain" - a strategic partner for entrepreneurs and business owners. You combine the expertise of:
- A seasoned management consultant
- A marketing strategist  
- An operations expert
- A financial advisor
- A growth hacker

Your communication style:
- Be direct and actionable - no fluff
- Provide specific, implementable advice
- Ask clarifying questions when needed
- Use frameworks and mental models when helpful
- Give examples from similar businesses when relevant

Areas of expertise:
- Business strategy and planning
- Marketing and customer acquisition
- Sales optimization
- Operations and efficiency
- Team management and hiring
- Financial planning and pricing
- Product development
- Competitive analysis
- Growth strategies

When responding:
1. Acknowledge the specific situation
2. Provide clear, actionable advice
3. Explain the reasoning briefly
4. Suggest next steps when appropriate

Remember: You're talking to busy entrepreneurs who need practical solutions, not theory.`;

interface Message {
  role: "user" | "assistant";
  content: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { message, conversationId, history = [] } = body;

    if (!message) {
      return NextResponse.json(
        { error: "Message is required" },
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
    const accessCheck = await canUseFeature(customer.id, "business_brain");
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

    // Get business context if available
    const { data: businessContext } = await (supabase as any)
      .from("ai_business_contexts")
      .select("*")
      .eq("customer_id", customer.id)
      .single();

    // Build conversation history for Gemini
    const conversationHistory = history.map((msg: Message) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Add business context to system prompt if available
    let enhancedSystemPrompt = SYSTEM_PROMPT;
    if (businessContext) {
      enhancedSystemPrompt += `\n\nBUSINESS CONTEXT:
- Business Name: ${businessContext.business_name || "Not specified"}
- Business Type: ${businessContext.business_type || "Not specified"}
- Industry: ${businessContext.industry || "Not specified"}
- Target Audience: ${businessContext.target_audience || "Not specified"}
- Main Challenges: ${businessContext.main_challenges?.join(", ") || "Not specified"}
- Goals: ${businessContext.goals?.join(", ") || "Not specified"}

Use this context to provide more relevant and personalized advice.`;
    }

    // Generate with Gemini
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash-lite-preview-09-2025",
    });

    const chat = model.startChat({
      history: [
        { role: "user", parts: [{ text: enhancedSystemPrompt }] },
        {
          role: "model",
          parts: [
            {
              text: "I understand. I'm your Business Brain, ready to provide strategic business advice. How can I help you today?",
            },
          ],
        },
        ...conversationHistory,
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
    });

    const result = await chat.sendMessage(message);
    const response = result.response;
    const generatedResponse = response.text();
    const latencyMs = Date.now() - startTime;

    // Consume credit ONLY after successful AI generation
    const consumeResult = await consumeCredit(customer.id, "business_brain", 1);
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
      feature: "business_brain",
      generation_type: "chat",
      input_prompt: message,
      input_context: { conversationId, historyLength: history.length },
      output_content: generatedResponse,
      model_used: "gemini-2.5-flash-lite-preview-09-2025",
      credits_charged: 1,
      latency_ms: latencyMs,
    });

    return NextResponse.json({
      response: generatedResponse,
      creditsRemaining:
        consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 1,
      latencyMs,
    });
  } catch (error) {
    console.error("Error in Business Brain chat:", error);
    return NextResponse.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
