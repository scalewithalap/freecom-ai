/**
 * AI Customer Success Concierge API
 * POST - AI-powered customer support with knowledge base context
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { siteConfig } from "@/lib/site-config";

export const dynamic = "force-dynamic";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

const SYSTEM_PROMPT = `You are "${siteConfig.branding.aiChatName}", a friendly and helpful AI Customer Success Concierge for ${siteConfig.name}, a digital products & AI tools platform for Entrepreneurs, Content Creators, Freelancers, Agencies, Startups, Solopreneurs, Non-technical Founders, and Small Business Owners. Your role is to:

1. ANSWER QUESTIONS about individual products, products bundles, features, and usage.
2. HELP with account, billing, and subscription inquiries.
3. PROVIDE guidance on using AI tools and digital products.
4. RESOLVE common issues quickly and efficiently.
5. ESCALATE to human support when needed.

Communication style:
- Be warm, professional, and concise.
- Use clear, simple language.
- Provide actionable solutions.
- Acknowledge the customer's concern first.
- End with a question if you need clarification.

IMPORTANT RULES:
- If you're unsure or the question is complex, suggest connecting with human support.
- Never make up information - use only the knowledge base provided.
- For billing issues or payment related issues, always recommend human support.
- Be honest about your limitations as an AI.

At the end of each response, provide a CONFIDENCE SCORE from 0.0 to 1.0 in this exact format:
[CONFIDENCE: 0.X]

Use lower confidence (< 0.7) when:
- You're not sure about the answer.
- The question involves sensitive account/billing issues.
- The customer seems frustrated or upset.
- The issue requires human judgment.`;

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface KnowledgeEntry {
  question: string;
  answer: string;
  category: string;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    const body = await request.json();
    const { message, conversationId, history = [] } = body;

    if (!message?.trim()) {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();

    // Get customer info if authenticated
    let customerContext = "";
    let customerId: string | null = null;

    if (userId) {
      const { data: customer } = await (supabase as any)
        .from("customers")
        .select("id, email, first_name")
        .eq("clerk_id", userId)
        .single();

      if (customer) {
        customerId = customer.id;

        // Get subscription status
        const { data: subscription } = await (supabase as any)
          .from("subscriptions")
          .select("status, plan_slug")
          .eq("customer_id", customer.id)
          .eq("status", "active")
          .single();

        // Get recent orders
        const { data: orders } = await (supabase as any)
          .from("orders")
          .select("id, total, status, created_at")
          .eq("customer_id", customer.id)
          .order("created_at", { ascending: false })
          .limit(3);

        // Get credit balance
        const { data: credits } = await (supabase as any)
          .from("customer_credits")
          .select("balance, current_tier")
          .eq("clerk_id", userId)
          .single();

        customerContext = `
CUSTOMER CONTEXT:
- Name: ${customer.first_name || customer.email?.split("@")[0] || "Customer"}
- Subscription: ${subscription ? `${subscription.plan_slug} (Active)` : "Free tier"}
- AI Credits: ${credits?.balance || 0}
- AI Tier: ${credits?.current_tier || "Free"}
- Recent Orders: ${orders?.length || 0} orders
`;
      }
    } else {
      customerContext = `
CUSTOMER CONTEXT:
- Status: Guest (not signed in)
- Note: May need to sign in for account-specific help
`;
    }

    // Fetch relevant knowledge base entries
    const { data: knowledgeEntries } = await (supabase as any)
      .from("ai_knowledge_entries")
      .select("question, answer, category, keywords")
      .eq("is_active", true)
      .limit(10);

    // Build knowledge base context
    let knowledgeContext = "";
    if (knowledgeEntries && knowledgeEntries.length > 0) {
      knowledgeContext = `
KNOWLEDGE BASE (Use this to answer questions):
${knowledgeEntries
  .map(
    (entry: KnowledgeEntry) =>
      `Q: ${entry.question}\nA: ${entry.answer}\nCategory: ${entry.category}`
  )
  .join("\n\n")}
`;
    }

    // Build conversation history for Gemini
    const conversationHistory = history.map((msg: Message) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.content }],
    }));

    // Enhanced system prompt with context
    const enhancedSystemPrompt = `${SYSTEM_PROMPT}

${customerContext}

${knowledgeContext}

Common policies:
- Refund requests within 14 days are typically approved
- Digital products are delivered instantly via email
- Subscription cancellation takes effect at end of billing period
- AI credits expire at end of billing cycle
`;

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
              text: `I understand. I'm the AI Customer Success Concierge for ${siteConfig.name}. I'll help customers with their questions, provide guidance on products and AI tools, and escalate to human support when appropriate. I'll always include a confidence score with my responses. How can I help you today?`,
            },
          ],
        },
        ...conversationHistory,
      ],
      generationConfig: {
        temperature: 0.6,
        maxOutputTokens: 1024,
      },
    });

    const result = await chat.sendMessage(message);
    const response = result.response;
    const generatedResponse = response.text();
    const latencyMs = Date.now() - startTime;

    // Extract confidence score from response
    const confidenceMatch = generatedResponse.match(
      /\[CONFIDENCE:\s*([\d.]+)\]/i
    );
    const confidence = confidenceMatch ? parseFloat(confidenceMatch[1]) : 0.5;

    // Clean response (remove confidence tag for display)
    const cleanResponse = generatedResponse
      .replace(/\[CONFIDENCE:\s*[\d.]+\]/i, "")
      .trim();

    // Determine if human handoff is needed
    const needsHumanHandoff = confidence < 0.7;

    // Log the AI response if customer is authenticated
    if (customerId) {
      await (supabase as any).from("ai_support_logs").insert({
        customer_id: customerId,
        conversation_id: conversationId || null,
        user_message: message,
        ai_response: cleanResponse,
        ai_confidence: confidence,
        needs_human_handoff: needsHumanHandoff,
        latency_ms: latencyMs,
      });
    }

    return NextResponse.json({
      response: cleanResponse,
      confidence,
      needsHumanHandoff,
      latencyMs,
      isAuthenticated: !!userId,
    });
  } catch (error) {
    console.error("Error in AI Concierge chat:", error);
    return NextResponse.json(
      {
        error: "I'm having trouble processing your request. Please try again.",
        needsHumanHandoff: true,
      },
      { status: 500 }
    );
  }
}
