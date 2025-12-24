import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

// GET /api/blog/authors - List blog authors
export async function GET(req: NextRequest) {
  try {
    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");

    let query = (supabase as any)
      .from("blog_authors")
      .select("*")
      .eq("is_active", true);

    if (slug) {
      query = query.eq("slug", slug).single();
      const { data: author, error } = await query;

      if (error || !author) {
        return NextResponse.json(
          { error: "Author not found" },
          { status: 404 }
        );
      }

      // Get author's posts

      const { data: posts } = await (supabase as any)
        .from("blog_posts")
        .select(
          "id, slug, title, excerpt, featured_image, category, published_at, reading_time"
        )
        .eq("author_id", author.id)
        .eq("is_published", true)
        .order("published_at", { ascending: false });

      return NextResponse.json({ author, posts: posts || [] });
    }

    // List all authors
    const { data: authors, error } = await query.order("name");

    if (error) {
      console.error("Error fetching authors:", error);
      return NextResponse.json({ authors: [] });
    }

    return NextResponse.json({ authors: authors || [] });
  } catch (error) {
    console.error("Error fetching authors:", error);
    return NextResponse.json({ authors: [] });
  }
}
