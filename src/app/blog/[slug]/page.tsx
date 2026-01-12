import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Clock,
  User,
  BookOpen,
  ChevronLeft,
  Package,
} from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumb } from "@/components/blog/Breadcrumb";
import { BlogPostContent } from "@/app/blog/[slug]/BlogPostContent";
import { HeroOrbs } from "@/components/shared/PageAnimations";

const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "Digital Store";

// ============================================
// TYPES
// ============================================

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
  published_at: string;
  reading_time: number | null;
  meta_title: string | null;
  meta_description: string | null;
}

interface Author {
  id: string;
  slug: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
}

interface RelatedPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  featured_image: string | null;
  category: string | null;
  tags: string[] | null;
  published_at: string;
  reading_time: number | null;
  author: string;
}

// ============================================
// DATA FETCHING
// ============================================

async function getBlogPost(slug: string): Promise<{
  post: BlogPost | null;
  author: Author | null;
  relatedPosts: RelatedPost[];
  categoryMap: Record<string, string>;
  categoryInfo: { slug: string; name: string } | null;
}> {
  const supabase = createServerSupabaseClient();

  // Fetch the blog post
  const { data: post, error } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();

  if (error || !post) {
    return {
      post: null,
      author: null,
      relatedPosts: [],
      categoryMap: {},
      categoryInfo: null,
    };
  }

  // Fetch author if author_id exists
  let author: Author | null = null;
  if (post.author_id) {
    const { data: authorData } = await supabase
      .from("blog_authors")
      .select("id, slug, name, bio, avatar_url")
      .eq("id", post.author_id)
      .single();
    author = authorData;
  }

  // Fetch all categories to build slug-to-name mapping
  const { data: categories } = await supabase
    .from("categories")
    .select("slug, name")
    .eq("is_active", true);

  const categoryMap: Record<string, string> = {};
  (categories || []).forEach((c: { slug: string; name: string }) => {
    categoryMap[c.slug] = c.name;
  });

  // Fetch the specific category for this post if it exists
  let categoryInfo: { slug: string; name: string } | null = null;
  if (post.category) {
    const { data: categoryData } = await supabase
      .from("categories")
      .select("slug, name")
      .eq("slug", post.category)
      .single();

    if (categoryData) {
      categoryInfo = categoryData;
    }
  }

  // Get related posts
  const relatedPosts = await getRelatedPosts(supabase, post as BlogPost);

  return {
    post: post as BlogPost,
    author,
    relatedPosts,
    categoryMap,
    categoryInfo,
  };
}

async function getRelatedPosts(
  supabase: ReturnType<typeof createServerSupabaseClient>,
  currentPost: BlogPost
): Promise<RelatedPost[]> {
  const { data: allPosts } = await supabase
    .from("blog_posts")
    .select(
      "id, slug, title, excerpt, featured_image, category, tags, published_at, reading_time, author"
    )
    .eq("is_published", true)
    .neq("id", currentPost.id)
    .order("published_at", { ascending: false })
    .limit(20);

  if (!allPosts || allPosts.length === 0) return [];

  // Score posts by relevance
  const currentTags = currentPost.tags || [];
  const currentCategory = currentPost.category;

  const scoredPosts = allPosts.map((post) => {
    let score = 1; // Base score so all posts appear even without matching tags/categories
    const postTags = post.tags || [];

    // Score by matching tags (2 points each)
    for (const tag of currentTags) {
      if (postTags.includes(tag)) score += 2;
    }

    // Score by matching category (3 points)
    if (currentCategory && post.category === currentCategory) score += 3;

    return { ...post, score };
  });

  // Sort by score (relevance) and recency, return top 4
  return (
    scoredPosts
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        // Secondary sort by date for equal scores
        return (
          new Date(b.published_at || 0).getTime() -
          new Date(a.published_at || 0).getTime()
        );
      })
      .slice(0, 4)
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      .map(({ score: _, ...post }) => post) as RelatedPost[]
  );
}

// ============================================
// METADATA
// ============================================

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { post } = await getBlogPost(slug);

  if (!post) {
    return {
      title: `Blog Post Not Found | ${SITE_NAME}`,
    };
  }

  return {
    title: post.meta_title || `${post.title} | ${SITE_NAME} Blog`,
    description: post.meta_description || post.excerpt || undefined,
    openGraph: {
      title: post.meta_title || post.title,
      description: post.meta_description || post.excerpt || undefined,
      type: "article",
      publishedTime: post.published_at,
      images: post.featured_image ? [post.featured_image] : undefined,
    },
  };
}

// ============================================
// UTILITIES
// ============================================

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatLongDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

// ============================================
// PAGE COMPONENT
// ============================================

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params;
  const { post, relatedPosts, categoryMap, categoryInfo } =
    await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  // Use categoryInfo if available, otherwise fall back to categoryMap lookup
  const displayCategories = categoryInfo
    ? [{ slug: categoryInfo.slug, name: categoryInfo.name }]
    : post.category
      ? [
          {
            slug: post.category,
            name: categoryMap[post.category] || post.category,
          },
        ]
      : [];

  return (
    <>
      <Header />
      <main className="pb-10 min-h-screen">
        {/* Hero Section */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Gradient Orbs Background */}
          <HeroOrbs />
          {/* Breadcrumb */}
          <div className="mb-8 mx-auto justify-between items-center flex">
            <Breadcrumb
              items={[
                ...(post.category
                  ? [
                      {
                        label: categoryMap[post.category] || post.category,
                        href: `/blog?category=${encodeURIComponent(post.category)}`,
                      },
                    ]
                  : [{ label: "Blog", href: "/blog" }]),
                { label: post.title },
              ]}
            />
            <Link
              href="/blog"
              className="hover:text-zh-primary transition-colors text-sm flex items-center group"
            >
              <ChevronLeft className="w-4 h-4 translate-x-0 group-hover:-translate-x-1 transition-all mr-0.5" />
              Back to Blogs
            </Link>
          </div>

          {/* Category*/}
          <div className="flex flex-wrap gap-3 mb-3 w-full justify-center items-center mx-auto">
            {displayCategories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/blog?category=${cat.slug}`}
                className="px-4 py-1.5 rounded-full border border-zh-primary text-[18px] font-bold text-zh-primary hover:border-purple-600 hover:text-purple-600 transition-colors leading-relaxed"
              >
                <span className="flex items-center gap-1">
                  <Package className="mr-1 w-5 h-5" />
                  {cat.name}
                </span>
              </Link>
            ))}
          </div>

          {/* Title */}
          <h1 className="font-heading mb-6 text-center items-center text-3xl mx-auto sm:text-4xl lg:text-6xl font-bold text-zh-headline leading-[1.15]">
            {post.title}
          </h1>

          {/* Excerpt */}
          {post.excerpt && (
            <p className="text-xl text-(--zh-body)/80 mx-auto mb-7 font-semibold text-center leading-relaxed">
              {post.excerpt}
            </p>
          )}

          <div className="flex flex-wrap gap-3 justify-center items-center mx-auto mb-9">
            <span className="text-[17px] font-semibold text-zh-headline">
              Tags:{" "}
            </span>
            {/* Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="flex flex-wrap gap-3">
                {post.tags.map((tag: string) => (
                  <Link
                    key={tag}
                    href={`/blog/tag/${encodeURIComponent(tag)}`}
                    className="text-[17px] font-semibold px-3 capitalize py-1.5 rounded-full border border-(--zh-headline)/30 text-zh-headline/70 hover:border-purple-600 hover:text-purple-600 transition-colors"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Featured Image - Centered */}
          {post.featured_image && (
            <div className="aspect-video relative mx-auto rounded-xl overflow-hidden mb-6 bg-gray-100">
              <Image
                src={post.featured_image}
                alt={post.title}
                priority
                fill
                className="object-cover"
              />
            </div>
          )}

          {/* Author Row & Share Buttons */}
          <div className="flex flex-wrap items-center mx-auto justify-between gap-4 pb-5 border-b border-[#e5e5e5]">
            {/* Author Info */}
            <div className="flex items-center gap-2">
              {/* Avatar */}
              <div className="shrink-0">
                {post.author ? (
                  <Image
                    src="/Zero-Headache-Avatar.png"
                    alt={SITE_NAME}
                    width={48}
                    height={48}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center">
                    <User className="w-6 h-6 text-gray-400" />
                  </div>
                )}
              </div>

              {/* Name & Date */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                <div>
                  <p className="text-xs text-(--zh-body)/60">Published by</p>
                  <p className="font-medium text-zh-headline">{post.author}</p>
                </div>
                <div className="hidden sm:block w-px h-8 bg-[#e5e5e5]" />
                <div>
                  <p className="text-xs text-(--zh-body)/60">Published on</p>
                  <p className="font-medium text-zh-headline">
                    {formatLongDate(post.published_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Share Buttons - Client Component */}
            <div>
              <BlogPostContent
                content=""
                tags={[]}
                postTitle={post.title}
                postSlug={post.slug}
                showShareOnly
              />
            </div>
          </div>
        </section>

        {/* Main Content Section - Two Column Layout */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Sticky Table of Contents - Desktop Sidebar */}
            <aside className="hidden lg:block lg:w-fit shrink-0 self-start sticky top-10 z-10">
              <div className="bg-white border border-[#e5e5e5]/60 rounded-2xl p-6 shadow-sm max-h-[calc(100vh-120px)] overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-1 h-5 bg-linear-to-b from-zh-primary to-purple-600 rounded-full" />
                  <h3 className="font-heading font-bold text-lg text-zh-headline">
                    Table of Contents
                  </h3>
                </div>
                <BlogPostContent
                  content={post.content || ""}
                  tags={[]}
                  showTocOnly
                  postTitle={post.title}
                  postSlug={post.slug}
                />
              </div>
            </aside>

            {/* Article Content */}
            <article className="flex-1 min-w-0">
              {/* Mobile TOC - Collapsible */}
              <div className="lg:hidden mb-8">
                <details className="group bg-white/80 backdrop-blur-sm border border-[#e5e5e5]/60 rounded-xl overflow-hidden">
                  <summary className="flex items-center justify-between p-4 cursor-pointer list-none">
                    <span className="font-heading font-semibold text-sm text-zh-headline">
                      Table of Contents
                    </span>
                    <svg
                      className="w-5 h-5 text-(--zh-body)/40 transition-transform group-open:rotate-180"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </summary>
                  <div className="px-4">
                    <BlogPostContent
                      content={post.content || ""}
                      tags={[]}
                      showTocOnly
                      postTitle={post.title}
                      postSlug={post.slug}
                    />
                  </div>
                </details>
              </div>

              {/* Main Blog Content */}
              <div className="overflow-hidden ml-3">
                <BlogPostContent
                  content={post.content || ""}
                  tags={post.tags || []}
                  postTitle={post.title}
                  postSlug={post.slug}
                  category={
                    post.category
                      ? categoryMap[post.category] || post.category
                      : undefined
                  }
                  categorySlug={post.category || undefined}
                />
              </div>
            </article>
          </div>
        </section>

        {/* Related Articles Section */}
        {relatedPosts.length > 0 && (
          <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#e5e5e5]">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-heading text-2xl font-bold text-zh-headline">
                Related Articles
              </h2>
              <div className="flex items-center gap-2">
                {/* Navigation arrows would go here for a carousel - simplified to grid */}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedPosts.map((relatedPost) => (
                <Link
                  key={relatedPost.id}
                  href={`/blog/${relatedPost.slug}`}
                  className="group block"
                >
                  {/* Thumbnail */}
                  <div className="aspect-4/3 rounded-lg overflow-hidden bg-gray-100 mb-4 relative">
                    {relatedPost.featured_image ? (
                      <Image
                        src={relatedPost.featured_image}
                        alt={relatedPost.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <BookOpen className="w-10 h-10 text-(--zh-body)/10" />
                      </div>
                    )}
                  </div>

                  {/* Meta */}
                  <div className="flex items-center gap-2 text-xs text-(--zh-body)/50 mb-2">
                    <span>{relatedPost.author}</span>
                    <span>•</span>
                    {relatedPost.reading_time && (
                      <>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {relatedPost.reading_time} min read
                        </span>
                      </>
                    )}
                  </div>

                  {/* Title */}
                  <h3 className="font-heading font-semibold text-zh-headline group-hover:text-zh-primary transition-colors mb-2 line-clamp-2">
                    {relatedPost.title}
                    <ArrowRight className="inline-block w-4 h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h3>

                  {/* Excerpt */}
                  {relatedPost.excerpt && (
                    <p className="text-sm text-(--zh-body)/60 line-clamp-2 mb-3">
                      {relatedPost.excerpt}
                    </p>
                  )}

                  {/* Tags & Date */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {relatedPost.category && (
                      <span className="px-2 py-0.5 rounded border border-[#e5e5e5] text-(--zh-body)/60">
                        {relatedPost.category}
                      </span>
                    )}
                    <span className="text-(--zh-body)/40">
                      {formatDate(relatedPost.published_at)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* View All Link */}
            <div className="mt-8">
              <Link
                href="/blog"
                className="inline-flex items-center gap-2 text-sm font-medium text-zh-headline hover:text-zh-primary transition-colors"
              >
                View all Posts
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
