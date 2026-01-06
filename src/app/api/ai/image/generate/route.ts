/**
 * AI Image Generation API
 * POST - Generate images using Gemini's Imagen model
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { consumeCredit, canUseFeature } from "@/lib/credits";

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

// Style preset prompts
const STYLE_PRESETS: Record<string, string> = {
  photorealistic:
    "Ultra-realistic, photographic quality, professional lighting, high detail, 8K resolution",
  minimalist:
    "Clean, minimal design, negative space, modern aesthetic, simple composition",
  commercial:
    "Professional product photography, studio lighting, commercial quality, advertising style",
  lifestyle:
    "Lifestyle photography, natural setting, authentic feel, warm tones, aspirational",
  vintage:
    "Retro aesthetic, film grain, nostalgic colors, vintage photography style",
  neon: "Vibrant neon colors, cyberpunk aesthetic, glowing effects, futuristic",
  watercolor:
    "Soft watercolor painting style, artistic, flowing colors, organic textures",
  "3d_render":
    "3D rendered, CGI quality, photorealistic materials, professional lighting",
};

// Aspect ratio dimensions (for reference in prompt)
const ASPECT_RATIOS: Record<
  string,
  { width: number; height: number; description: string }
> = {
  "1:1": { width: 1024, height: 1024, description: "square format" },
  "4:3": { width: 1024, height: 768, description: "standard landscape format" },
  "3:4": { width: 768, height: 1024, description: "standard portrait format" },
  "16:9": {
    width: 1024,
    height: 576,
    description: "widescreen landscape format",
  },
  "9:16": {
    width: 576,
    height: 1024,
    description: "vertical mobile/story format",
  },
  "21:9": {
    width: 1024,
    height: 439,
    description: "ultra-wide cinematic format",
  },
};

export async function POST(request: NextRequest) {
  const startTime = Date.now();

  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      prompt,
      stylePreset = "photorealistic",
      aspectRatio = "1:1",
      negativePrompt = "",
    } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required" },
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
    const accessCheck = await canUseFeature(customer.id, "virtual_studio");
    if (!accessCheck.allowed) {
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

    // Build enhanced prompt with style and aspect ratio
    const stylePrompt =
      STYLE_PRESETS[stylePreset] || STYLE_PRESETS.photorealistic;
    const aspectInfo = ASPECT_RATIOS[aspectRatio] || ASPECT_RATIOS["1:1"];

    const fullPrompt = `Create an image: ${prompt}

Style: ${stylePrompt}
Aspect Ratio: ${aspectInfo.description}
${negativePrompt ? `Avoid: ${negativePrompt}` : ""}

Make sure the image is high quality, professionally composed, and suitable for commercial use.`;

    // Generate image using Gemini's Imagen model
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash-exp-image-generation",
    });

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: fullPrompt }] }],
      generationConfig: {
        responseModalities: ["Text", "Image"],
      } as any,
    });

    const response = result.response;
    const latencyMs = Date.now() - startTime;

    // Extract image from response
    let imageData: string | null = null;
    let generatedText = "";

    if (response.candidates && response.candidates[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          // Image data is base64 encoded
          imageData = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        } else if (part.text) {
          generatedText = part.text;
        }
      }
    }

    if (!imageData) {
      return NextResponse.json(
        { error: "Failed to generate image. Please try a different prompt." },
        { status: 500 }
      );
    }

    // Consume credits ONLY after successful generation
    const consumeResult = await consumeCredit(customer.id, "virtual_studio", 2);
    if (!consumeResult.success) {
      console.error(
        "Credit consumption failed after successful generation:",
        consumeResult.errorMessage
      );
    }

    // Log the generation
    await (supabase as any).from("ai_image_generations").insert({
      customer_id: customer.id,
      prompt,
      negative_prompt: negativePrompt || null,
      style_preset: stylePreset,
      aspect_ratio: aspectRatio,
      image_url: imageData, // Storing base64 for now - could upload to storage
      model_used: "gemini-2.0-flash-exp-image-generation",
      generation_params: { stylePreset, aspectRatio, negativePrompt },
      credits_charged: 2,
      latency_ms: latencyMs,
    });

    return NextResponse.json({
      imageUrl: imageData,
      text: generatedText,
      stylePreset,
      aspectRatio,
      creditsRemaining:
        consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 2,
      latencyMs,
    });
  } catch (error) {
    console.error("Error generating image:", error);
    return NextResponse.json(
      { error: "Failed to generate image" },
      { status: 500 }
    );
  }
}

// GET - Fetch user's image generation history
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = parseInt(searchParams.get("offset") || "0");

    const supabase = createServerSupabaseClient();

    // Get customer ID
    const { data: customer } = await (supabase as any)
      .from("customers")
      .select("id")
      .eq("clerk_id", userId)
      .single();

    if (!customer) {
      return NextResponse.json({ generations: [], total: 0 });
    }

    // Fetch generations
    const { data: generations, count } = await (supabase as any)
      .from("ai_image_generations")
      .select("*", { count: "exact" })
      .eq("customer_id", customer.id)
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    return NextResponse.json({
      generations: generations || [],
      total: count || 0,
      limit,
      offset,
    });
  } catch (error) {
    console.error("Error fetching image generations:", error);
    return NextResponse.json(
      { error: "Failed to fetch generations" },
      { status: 500 }
    );
  }
}
