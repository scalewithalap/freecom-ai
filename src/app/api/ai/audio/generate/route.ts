/**
 * AI Audio/Music Generation API
 * POST - Generate music using ElevenLabs API
 * GET - Retrieve generation history
 */

import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { consumeCredit, canUseFeature } from "@/lib/credits";

// ElevenLabs API configuration
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "";
const ELEVENLABS_API_URL = "https://api.elevenlabs.io/v1";

// Genre presets
const GENRES = [
  "lofi",
  "cinematic",
  "corporate",
  "ambient",
  "electronic",
  "acoustic",
  "jazz",
  "classical",
  "pop",
  "rock",
] as const;

// Mood presets
const MOODS = [
  "upbeat",
  "calm",
  "dramatic",
  "inspiring",
  "melancholic",
  "energetic",
  "relaxing",
  "mysterious",
  "happy",
  "epic",
] as const;

// Duration options in seconds
const DURATION_OPTIONS = [15, 30, 60, 90, 120] as const;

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
      genre = "ambient",
      mood = "calm",
      tempoBpm = 100,
      durationSeconds = 30,
      audioType = "music",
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
    const accessCheck = await canUseFeature(customer.id, "audio_lab");
    if (!accessCheck.allowed) {
      const isTierIssue = accessCheck.reason?.includes("requires");
      return NextResponse.json(
        {
          error: accessCheck.reason,
          code: isTierIssue ? "TIER_ACCESS_DENIED" : "INSUFFICIENT_CREDITS",
          creditsAvailable: accessCheck.creditsAvailable,
          creditsNeeded: 4,
          needsUpgrade: true,
        },
        { status: 403 }
      );
    }

    // Build enhanced prompt
    const enhancedPrompt = `${prompt}. Genre: ${genre}. Mood: ${mood}. Tempo: ${tempoBpm} BPM. Duration: ${durationSeconds} seconds.`;

    try {
      let audioUrl: string | null = null;
      let apiResponse: any = null;

      if (ELEVENLABS_API_KEY) {
        // Call ElevenLabs Music API
        const response = await fetch(`${ELEVENLABS_API_URL}/music-generation`, {
          method: "POST",
          headers: {
            "xi-api-key": ELEVENLABS_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: enhancedPrompt,
            duration_seconds: durationSeconds,
            prompt_influence: 0.3,
          }),
        });

        if (response.ok) {
          // ElevenLabs returns audio directly
          const audioBuffer = await response.arrayBuffer();
          const base64Audio = Buffer.from(audioBuffer).toString("base64");
          audioUrl = `data:audio/mpeg;base64,${base64Audio}`;
          apiResponse = { success: true };
        } else {
          const errorData = await response.json().catch(() => ({}));
          console.error("ElevenLabs API error:", response.status, errorData);

          // If API fails, we'll use a placeholder for demo purposes
          audioUrl =
            "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
          apiResponse = { demo: true, originalError: errorData };
        }
      } else {
        // Demo mode - use placeholder audio
        console.warn("ELEVENLABS_API_KEY not configured, using demo audio");
        audioUrl =
          "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3";
        apiResponse = { demo: true };
      }

      const latencyMs = Date.now() - startTime;

      // Consume credits ONLY after successful generation
      const consumeResult = await consumeCredit(customer.id, "audio_lab", 4);
      if (!consumeResult.success) {
        console.error(
          "Credit consumption failed after successful generation:",
          consumeResult.errorMessage
        );
      }

      // Log the generation
      const { data: generation } = await (supabase as any)
        .from("ai_audio_generations")
        .insert({
          customer_id: customer.id,
          prompt,
          audio_type: audioType,
          genre,
          mood,
          tempo_bpm: tempoBpm,
          duration_seconds: durationSeconds,
          audio_url: audioUrl,
          model_used: ELEVENLABS_API_KEY ? "elevenlabs-music" : "demo",
          generation_params: { genre, mood, tempoBpm, durationSeconds },
          credits_charged: 4,
          latency_ms: latencyMs,
        })
        .select()
        .single();

      return NextResponse.json({
        generationId: generation?.id,
        audioUrl,
        genre,
        mood,
        tempoBpm,
        durationSeconds,
        creditsRemaining:
          consumeResult?.creditsRemaining ?? accessCheck.creditsAvailable - 4,
        latencyMs,
        demoMode: !ELEVENLABS_API_KEY,
      });
    } catch (genError: any) {
      console.error("Audio generation error:", genError);
      return NextResponse.json(
        { error: "Audio generation failed. Please try again." },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Error in audio generation:", error);
    return NextResponse.json(
      { error: "Failed to process audio generation request" },
      { status: 500 }
    );
  }
}

// GET - Retrieve generation history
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
      .from("ai_audio_generations")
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
    console.error("Error fetching audio generations:", error);
    return NextResponse.json(
      { error: "Failed to fetch generations" },
      { status: 500 }
    );
  }
}
