/**
 * Public Content Types API
 * Read-only endpoint for AI Studio to fetch active content types
 */

import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface ContentType {
  id: string;
  key: string;
  label: string;
  icon: string;
  system_prompt: string | null;
  placeholder: string | null;
  display_order: number;
}

// GET - List active content types for public use
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    const { data: contentTypes, error } = await (supabase as any)
      .from("ai_content_types")
      .select("id, key, label, icon, system_prompt, placeholder, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true });

    if (error) {
      // Table might not exist yet, return fallback
      console.error("Error fetching content types:", error);
      return NextResponse.json({
        contentTypes: [],
        fallback: true,
      });
    }

    return NextResponse.json({
      contentTypes: (contentTypes as ContentType[]) || [],
    });
  } catch (error) {
    console.error("Error in content types GET:", error);
    return NextResponse.json({
      contentTypes: [],
      fallback: true,
    });
  }
}
