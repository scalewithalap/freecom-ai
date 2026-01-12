import { NextRequest, NextResponse } from "next/server";
import { verifyAdmin } from "@/lib/admin/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { logAdminAction } from "@/lib/admin/audit-log";
import { siteConfig } from "@/lib/site-config";

// GET /api/admin/blog - List all blog posts (admin view)
export async function GET(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status"); // 'published', 'draft', or null for all

    let query = (supabase as any)
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false });

    if (status === "published") {
      query = query.eq("is_published", true);
    } else if (status === "draft") {
      query = query.eq("is_published", false);
    }

    const { data: posts, error } = await query;

    if (error) {
      console.error("Error fetching blog posts:", error);
      return NextResponse.json({ posts: [] });
    }

    return NextResponse.json({ posts: posts || [] });
  } catch (error) {
    console.error("Error fetching blog posts:", error);
    return NextResponse.json({ posts: [] });
  }
}

// POST /api/admin/blog - Create a new blog post
export async function POST(req: NextRequest) {
  const adminContext = await verifyAdmin();
  if (!adminContext || !adminContext.isAdmin) {
    return NextResponse.json(
      { error: "Admin access required" },
      { status: 403 }
    );
  }

  try {
    const supabase = createServerSupabaseClient();
    const body = await req.json();

    const {
      slug,
      title,
      excerpt,
      content,
      featured_image,
      category,
      categories,
      tags,
      author,
      author_id,
      is_published,
      is_featured,
      meta_title,
      meta_description,
      og_image,
    } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { error: "Missing required fields: title, slug" },
        { status: 400 }
      );
    }

    // Calculate reading time (approx 200 words per minute)
    const wordCount = content
      ? content
          .replace(/<[^>]*>/g, "")
          .split(/\s+/)
          .filter(Boolean).length
      : 0;
    const reading_time = Math.max(1, Math.ceil(wordCount / 200));

    const postData = {
      slug,
      title,
      excerpt: excerpt || "",
      content: content || "",
      featured_image: featured_image || null,
      category:
        category ||
        (categories && categories.length > 0 ? categories[0] : "General"),
      categories: categories || [],
      tags: tags || [],
      author: author || siteConfig.name,
      author_id: author_id || null,
      is_published: is_published || false,
      is_featured: is_featured || false,
      meta_title: meta_title || null,
      meta_description: meta_description || null,
      og_image: og_image || null,
      reading_time,
      published_at: is_published ? new Date().toISOString() : null,
    };

    const { data: post, error } = await (supabase as any)
      .from("blog_posts")
      .insert(postData)
      .select()
      .single();

    if (error) {
      console.error("Error creating blog post:", error);
      return NextResponse.json(
        { error: "Failed to create blog post" },
        { status: 500 }
      );
    }

    // Log audit action
    await logAdminAction({
      adminEmail: adminContext.email,
      adminId: adminContext.userId,
      action: "create_blog_post",
      targetType: "blog_post",
      targetId: post.id,
      newValue: {
        title: post.title,
        slug: post.slug,
        is_published: post.is_published,
      },
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    console.error("Error creating blog post:", error);
    return NextResponse.json(
      { error: "Failed to create blog post" },
      { status: 500 }
    );
  }
}
