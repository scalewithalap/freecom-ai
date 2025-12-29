import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock, User, BookOpen, Package2 } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Breadcrumb } from "@/components/blog/Breadcrumb";
import { NewsletterSidebar } from "@/components/blog/NewsletterSidebar";
import { BlogPostContent } from "@/app/blog/[slug]/BlogPostContent";
import { HeroOrbs } from "@/components/shared/PageAnimations";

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
    return { post: null, author: null, relatedPosts: [], categoryMap: {} };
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

  // Fetch categories to build slug-to-name mapping
  const { data: categories } = await supabase
    .from("categories")
    .select("slug, name")
    .eq("is_active", true);

  const categoryMap: Record<string, string> = {};
  (categories || []).forEach((c: { slug: string; name: string }) => {
    categoryMap[c.slug] = c.name;
  });

  // Get related posts
  const relatedPosts = await getRelatedPosts(supabase, post as BlogPost);

  return { post: post as BlogPost, author, relatedPosts, categoryMap };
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
      title: "Blog Post Not Found | Zero Headache",
    };
  }

  return {
    title: post.meta_title || `${post.title} | Zero Headache Blog`,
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
  const { post, author, relatedPosts, categoryMap } = await getBlogPost(slug);

  if (!post) {
    notFound();
  }

  // Map category slugs to names using categoryMap
  const categorySlugs = post.categories?.length
    ? post.categories
    : post.category
      ? [post.category]
      : [];

  const displayCategories = categorySlugs.map((slug) => ({
    slug,
    name: categoryMap[slug] || slug,
  }));

  return (
    <>
      <Header />
      <main className="pt-25 pb-10 min-h-screen glass-page-section">
        {/* Hero Section */}
        <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Gradient Orbs Background */}
          <HeroOrbs />
          {/* Breadcrumb */}
          <div className="mb-8 justify-center items-center flex">
            <Breadcrumb
              items={[
                ...(post.category
                  ? [
                      {
                        label: post.category,
                        href: `/blog?category=${encodeURIComponent(post.category)}`,
                      },
                    ]
                  : [{ label: "Blog", href: "/blog" }]),
                { label: post.title },
              ]}
            />
          </div>

          {/* Title */}
          <h1 className="font-heading text-center items-center text-3xl max-w-6xl mx-auto sm:text-4xl lg:text-5xl font-bold text-[#070707] mb-4 leading-tight">
            {post.title}
          </h1>

          {/* Excerpt */}
          {post.excerpt && (
            <p className="text-lg text-[#1a1a1a]/70 max-w-6xl mx-auto mb-6 text-center leading-relaxed">
              {post.excerpt}
            </p>
          )}

          {/* Category Tags, Blog Tags & Date - All on same row */}
          <div className="flex flex-wrap gap-3 mb-8 w-full justify-center items-center mx-auto">
            {/* Categories */}
            {displayCategories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/blog?category=${encodeURIComponent(cat.slug)}`}
                className="capitalize text-sm font-semibold text-center border border-[#CB0000] hover:border-[#6900FF] rounded-2xl px-4 py-2 text-[#CB0000] hover:text-[#6900FF] transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Package2 className="w-4 h-4" />
                  {cat.name}
                </div>
              </Link>
            ))}

            <div className=" rounded-full px-3 py-1.5 border border-[#6900FF] hover:border-[#CB0000]">
              {/* Tags */}
              {post.tags &&
                post.tags.length > 0 &&
                post.tags.map((tag: string) => (
                  <Link
                    key={tag}
                    href={`/blog?tag=${encodeURIComponent(tag)}`}
                    className="capitalize text-sm font-medium text-center mr-2.5 text-[#6900FF] hover:text-[#CB0000] transition-colors"
                  >
                    #{tag}
                  </Link>
                ))}
            </div>
          </div>

          {/* Featured Image - Centered */}
          {post.featured_image && (
            <div className="min-h-[300px] relative aspect-video max-w-6xl mx-auto rounded-xl overflow-hidden mb-8 bg-gray-100">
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
          <div className="flex flex-wrap items-center max-w-6xl mx-auto justify-between gap-4 pb-8 border-b border-[#e5e5e5]">
            {/* Author Info */}
            <div className="flex items-center gap-4">
              {/* Avatar */}
              <div className="shrink-0">
                {author?.avatar_url ? (
                  <Image
                    src={author.avatar_url}
                    alt={author.name}
                    width={48}
                    height={48}
                    className="rounded-full"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-linear-to-br from-[#CB0000]/20 to-[#6900FF]/20 flex items-center justify-center">
                    <User className="w-6 h-6 text-[#1a1a1a]/40" />
                  </div>
                )}
              </div>

              {/* Name & Date */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                <div>
                  <p className="text-xs text-[#1a1a1a]/50">Published by</p>
                  <p className="font-medium text-[#070707]">
                    {author?.name || post.author}
                  </p>
                </div>
                <div className="hidden sm:block w-px h-8 bg-[#e5e5e5]" />
                <div>
                  <p className="text-xs text-[#1a1a1a]/50">Published on</p>
                  <p className="font-medium text-[#070707]">
                    {formatLongDate(post.published_at)}
                  </p>
                </div>
              </div>
            </div>

            {/* Share Buttons - Client Component */}
            <BlogPostContent
              content=""
              tags={[]}
              showShareOnly
              postTitle={post.title}
              postSlug={post.slug}
            />
          </div>
        </section>

        {/* Two-Row Layout */}
        <section className="max-w-6xl mx-auto">
          <div className="flex-row gap-8 lg:gap-12">
            <div className="flex items-stretch gap-6 mb-8">
              {/* Table of Contents - Newsletter*/}
              <BlogPostContent
                content={post.content || ""}
                tags={[]}
                showTocOnly
                postTitle={post.title}
                postSlug={post.slug}
              />
              <NewsletterSidebar />
            </div>

            {/* Main Content - Shows first on mobile, second on desktop */}
            <article className="flex-1 min-w-0 overflow-hidden">
              {/* Article Content */}
              <BlogPostContent
                content={post.content || ""}
                tags={post.tags || []}
                postTitle={post.title}
                postSlug={post.slug}
              />
            </article>
          </div>
        </section>

        {/* Related Articles Section */}
        {relatedPosts.length > 0 && (
          <section className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-[#e5e5e5]">
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-heading text-2xl font-bold text-[#070707]">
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
                        <BookOpen className="w-10 h-10 text-[#1a1a1a]/10" />
                      </div>
                    )}
                  </div>

                  {/* Meta */}
                  <div className="flex items-center gap-2 text-xs text-[#1a1a1a]/50 mb-2">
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
                  <h3 className="font-heading font-semibold text-[#070707] group-hover:text-[#CB0000] transition-colors mb-2 line-clamp-2">
                    {relatedPost.title}
                    <ArrowRight className="inline-block w-4 h-4 ml-1 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </h3>

                  {/* Excerpt */}
                  {relatedPost.excerpt && (
                    <p className="text-sm text-[#1a1a1a]/60 line-clamp-2 mb-3">
                      {relatedPost.excerpt}
                    </p>
                  )}

                  {/* Tags & Date */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {relatedPost.category && (
                      <span className="px-2 py-0.5 rounded border border-[#e5e5e5] text-[#1a1a1a]/60">
                        {relatedPost.category}
                      </span>
                    )}
                    <span className="text-[#1a1a1a]/40">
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
                className="inline-flex items-center gap-2 text-sm font-medium text-[#070707] hover:text-[#CB0000] transition-colors"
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
