import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/blog - List published blog posts (public)
export async function GET(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const featured = searchParams.get("featured");
    const category = searchParams.get("category");
    const limit = searchParams.get("limit");

    // Fetch categories to build slug-to-name mapping
    const { data: categories } = await (supabase as any)
      .from("categories")
      .select("slug, name")
      .eq("is_active", true);

    const categoryMap: Record<string, string> = {};
    (categories || []).forEach((c: { slug: string; name: string }) => {
      categoryMap[c.slug] = c.name;
    });

    let query = (supabase as any)
      .from("blog_posts")
      .select(
        "id, slug, title, excerpt, content, featured_image, category, tags, author, is_featured, published_at, reading_time"
      )
      .eq("is_published", true)
      .order("published_at", { ascending: false });

    if (featured === "true") {
      query = query.eq("is_featured", true);
    }

    if (category) {
      query = query.eq("category", category);
    }

    // Filter by tags (comma-separated)
    const tags = searchParams.get("tags");
    if (tags) {
      const tagList = tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (tagList.length > 0) {
        query = query.overlaps("tags", tagList);
      }
    }

    if (limit) {
      query = query.limit(parseInt(limit, 10));
    }

    const { data: posts, error } = await query;

    if (error) {
      console.error("Error fetching blog posts:", error);
      return NextResponse.json({ posts: [], categoryMap: {} });
    }

    return NextResponse.json({ posts: posts || [], categoryMap });
  } catch (error) {
    console.error("Error fetching blog posts:", error);
    return NextResponse.json({ posts: [], categoryMap: {} });
  }
}
