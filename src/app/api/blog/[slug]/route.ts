import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  featured_image: string | null;
  category: string | null;
  categories: string[] | null;
  tags: string[] | null;
  author: string;
  author_id: string | null;
  is_published: boolean;
  is_featured: boolean;
  enable_comments: boolean;
  published_at: string;
  reading_time: number | null;
  meta_title: string | null;
  meta_description: string | null;
  og_image: string | null;
}

// GET /api/blog/[slug] - Get single published blog post by slug
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;

  try {
    const supabase = createServerSupabaseClient();

    const { data: post, error } = await (supabase as any)
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .single();

    if (error || !post) {
      return NextResponse.json(
        { error: "Blog post not found" },
        { status: 404 }
      );
    }

    // Fetch author if author_id exists
    let author = null;
    if (post.author_id) {
      const { data: authorData } = await (supabase as any)
        .from("blog_authors")
        .select("id, slug, name, bio, avatar_url, website, twitter, linkedin")
        .eq("id", post.author_id)
        .single();
      author = authorData;
    }

    // Get related posts (based on tags and category)
    const relatedPosts = await getRelatedPosts(supabase, post);

    return NextResponse.json({ post, author, relatedPosts });
  } catch (error) {
    console.error("Error fetching blog post:", error);
    return NextResponse.json(
      { error: "Failed to fetch blog post" },
      { status: 500 }
    );
  }
}

async function getRelatedPosts(supabase: any, currentPost: BlogPost) {
  // Get all published posts except current
  const { data: allPosts } = await supabase
    .from("blog_posts")
    .select(
      "id, slug, title, excerpt, featured_image, category, categories, tags, published_at, reading_time"
    )
    .eq("is_published", true)
    .neq("id", currentPost.id)
    .order("published_at", { ascending: false })
    .limit(20);

  if (!allPosts || allPosts.length === 0) return [];

  // Score posts by relevance
  const currentTags = currentPost.tags || [];
  const currentCategory = currentPost.category;
  const currentCategories = currentPost.categories || [];
  const now = new Date();

  const scoredPosts = allPosts.map((post: BlogPost & { score?: number }) => {
    let score = 0;
    const postTags = post.tags || [];
    const postCategories = post.categories || [];

    // Score by matching tags (2 points each)
    for (const tag of currentTags) {
      if (postTags.includes(tag)) score += 2;
    }

    // Score by matching category (1 point)
    if (currentCategory && post.category === currentCategory) score += 1;

    // Score by matching categories array (1 point each)
    for (const cat of currentCategories) {
      if (postCategories.includes(cat)) score += 1;
    }

    // Boost recent posts (within 30 days)
    const postDate = new Date(post.published_at);
    const daysDiff =
      (now.getTime() - postDate.getTime()) / (1000 * 60 * 60 * 24);
    if (daysDiff < 30) score += 0.5;

    return { ...post, score };
  });

  // Sort by score and return top 3
  return scoredPosts
    .sort((a: { score: number }, b: { score: number }) => b.score - a.score)
    .slice(0, 3)
    .map(({ score: _score, ...post }: { score: number } & BlogPost) => post);
}
