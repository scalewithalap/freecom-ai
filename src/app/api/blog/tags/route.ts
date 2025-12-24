import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/blog/tags - Get all tags with counts
export async function GET() {
  try {
    const supabase = createServerSupabaseClient();

    // Get all published posts with tags

    const { data: posts, error } = await (supabase as any)
      .from("blog_posts")
      .select("tags")
      .eq("is_published", true);

    if (error) {
      console.error("Error fetching tags:", error);
      return NextResponse.json({ tags: [] });
    }

    // Count tag occurrences
    const tagCounts: Record<string, number> = {};

    for (const post of posts || []) {
      const tags = post.tags || [];
      for (const tag of tags) {
        if (tag && typeof tag === "string") {
          const normalizedTag = tag.toLowerCase().trim();
          tagCounts[normalizedTag] = (tagCounts[normalizedTag] || 0) + 1;
        }
      }
    }

    // Convert to array and sort by count
    const sortedTags = Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);

    return NextResponse.json({ tags: sortedTags });
  } catch (error) {
    console.error("Error fetching tags:", error);
    return NextResponse.json({ tags: [] });
  }
}
