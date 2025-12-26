"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Clock, Loader2, ArrowRight, BookOpen } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TableOfContents } from "@/components/blog/TableOfContents";
import { BlogShareButtons } from "@/components/blog/BlogShareButtons";
import { AuthorCard } from "@/components/blog/AuthorCard";
import { NewsletterSignupInline } from "@/components/blog/NewsletterSignupInline";
import { sanitizeRichContent } from "@/lib/sanitize";
import {
  HeroOrbs,
  MinimalOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";
import {
  ArticleSchema,
  BreadcrumbSchema,
} from "@/components/seo/StructuredData";

interface Author {
  id: string;
  slug: string;
  name: string;
  bio: string | null;
  avatar_url: string | null;
  website: string | null;
  twitter: string | null;
  linkedin: string | null;
}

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
  is_featured: boolean;
  published_at: string;
  reading_time?: number;
  meta_title: string | null;
  meta_description: string | null;
}

interface RelatedPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  featured_image: string | null;
  category: string | null;
  published_at: string;
  reading_time?: number;
}

// Calculate read time from content (approx 200 words per minute)
function calculateReadTime(content: string | null): string {
  if (!content) return "1 min read";
  const text = content.replace(/<[^>]*>/g, ""); // Strip HTML
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export default function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [author, setAuthor] = useState<Author | null>(null);
  const [relatedPosts, setRelatedPosts] = useState<RelatedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    async function fetchPost() {
      try {
        const res = await fetch(`/api/blog/${slug}`);
        if (res.ok) {
          const data = await res.json();
          setPost(data.post);
          setAuthor(data.author || null);
          setRelatedPosts(data.relatedPosts || []);
        } else {
          setNotFound(true);
        }
      } catch (error) {
        console.error("Error fetching post:", error);
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    }
    fetchPost();
  }, [slug]);

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#CB0000] mx-auto mb-4" />
              <p className="text-[#1a1a1a]/60">Loading article...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (notFound || !post) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <motion.div
              className="glass-content-card p-12 text-center max-w-md"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-6">
                <BookOpen className="w-8 h-8 text-[#1a1a1a]/30" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                Post Not Found
              </h1>
              <p className="text-[#1a1a1a]/60 mb-6">
                The blog post you&apos;re looking for doesn&apos;t exist or has
                been removed.
              </p>
              <Link href="/blog">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-6 group">
                  <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                  Back to Blog
                </Button>
              </Link>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const readTime = post.reading_time
    ? `${post.reading_time} min read`
    : calculateReadTime(post.content);

  return (
    <>
      <Header />
      {/* SEO Structured Data */}
      <ArticleSchema
        headline={post.title}
        description={post.excerpt || post.title}
        image={post.featured_image || "/Siteicon.png"}
        url={`${process.env.NEXT_PUBLIC_SITE_URL || "https://zeroheadache.co"}/blog/${post.slug}`}
        datePublished={post.published_at}
        authorName={author?.name || post.author}
        category={post.categories?.[0] || post.category || undefined}
        readingTime={post.reading_time}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", url: "/" },
          { name: "Blog", url: "/blog" },
          ...(post.categories?.[0]
            ? [
                {
                  name: post.categories[0],
                  url: `/blog/category/${encodeURIComponent(post.categories[0])}`,
                },
              ]
            : []),
          { name: post.title },
        ]}
      />
      <main className="pt-24 pb-20 overflow-x-hidden">
        {/* Hero */}
        <section className="glass-hero-section py-12 relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <Link
                href="/blog"
                className="inline-flex items-center text-[#1a1a1a]/60 hover:text-[#CB0000] mb-6 transition-colors group"
              >
                <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                Back to Blog
              </Link>

              <div className="flex items-center gap-3 mb-4 flex-wrap">
                {/* Categories */}
                {post.categories && post.categories.length > 0 ? (
                  post.categories.map((cat) => (
                    <Badge
                      key={cat}
                      variant="outline"
                      className="text-[#6900FF] border-[#6900FF]/30"
                    >
                      {cat}
                    </Badge>
                  ))
                ) : (
                  <Badge
                    variant="outline"
                    className="text-[#6900FF] border-[#6900FF]/30"
                  >
                    {post.category || "General"}
                  </Badge>
                )}
                <span className="text-sm text-gray-500 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {readTime}
                </span>
              </div>

              <h1 className="font-heading text-3xl md:text-4xl lg:text-5xl font-bold text-[#070707] mb-6">
                {post.title}
              </h1>

              {/* Author and Date */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-gray-500">
                {author ? (
                  <AuthorCard author={author} variant="compact" />
                ) : (
                  <span className="font-medium text-[#070707]">
                    {post.author}
                  </span>
                )}
                <span className="text-gray-300 hidden sm:block">•</span>
                <span>
                  {new Date(post.published_at).toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </span>
              </div>

              {/* Tags */}
              {post.tags && post.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-4">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      href={`/blog/tag/${encodeURIComponent(tag)}`}
                    >
                      <Badge
                        variant="secondary"
                        className="text-xs hover:bg-gray-200 cursor-pointer"
                      >
                        #{tag}
                      </Badge>
                    </Link>
                  ))}
                </div>
              )}

              {/* Share Buttons */}
              <div className="mt-6">
                <BlogShareButtons
                  title={post.title}
                  description={post.excerpt || ""}
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Featured Image */}
        {post.featured_image && (
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 -mt-4 mb-8">
            <div className="relative w-full aspect-video rounded-2xl shadow-lg overflow-hidden">
              <Image
                src={post.featured_image}
                alt={post.title}
                fill
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
                priority
              />
            </div>
          </div>
        )}

        {/* Content with Table of Contents sidebar */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid lg:grid-cols-[1fr_250px] gap-8">
            {/* Main Article */}
            <article className="overflow-hidden">
              <div
                className="prose prose-lg max-w-none text-gray-700 leading-relaxed wrap-break-word
                  prose-headings:font-heading prose-headings:text-[#070707] prose-headings:wrap-break-word
                  prose-h1:text-3xl prose-h1:font-bold prose-h1:mt-10 prose-h1:mb-6
                  prose-h2:text-2xl prose-h2:font-bold prose-h2:mt-8 prose-h2:mb-4
                  prose-h3:text-xl prose-h3:font-bold prose-h3:mt-6 prose-h3:mb-3
                  prose-p:mb-4 prose-p:wrap-break-word
                  prose-a:text-[#CB0000] prose-a:no-underline hover:prose-a:underline prose-a:wrap-break-word
                  prose-strong:text-[#070707]
                  prose-ul:list-disc prose-ul:ml-6 prose-ul:my-4
                  prose-ol:list-decimal prose-ol:ml-6 prose-ol:my-4
                  prose-li:mb-2
                  prose-blockquote:border-l-4 prose-blockquote:border-[#CB0000] prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-gray-600
                  prose-code:bg-gray-100 prose-code:px-1 prose-code:rounded prose-code:font-mono prose-code:text-sm prose-code:break-all
                  prose-pre:bg-gray-100 prose-pre:rounded-lg prose-pre:p-4 prose-pre:overflow-x-auto
                  prose-img:max-w-full prose-img:h-auto prose-img:rounded-lg"
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichContent(post.content || ""),
                }}
              />

              {/* Newsletter Signup */}
              <NewsletterSignupInline
                postId={post.id}
                source="blog_post"
                className="mt-12"
              />

              {/* Author Card (Full) */}
              {author && (
                <div className="mt-12 pt-8 border-t border-gray-200">
                  <h3 className="font-heading font-bold text-lg text-[#070707] mb-4">
                    About the Author
                  </h3>
                  <AuthorCard author={author} variant="full" />
                </div>
              )}
            </article>

            {/* Sidebar with Table of Contents */}
            <aside className="hidden lg:block">
              <div className="sticky top-28">
                <TableOfContents content={post.content || ""} />
              </div>
            </aside>
          </div>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <section className="glass-page-section py-16 relative border-t border-gray-200/60">
            <MinimalOrbs />
            <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
              <motion.h2
                className="font-heading font-bold text-2xl text-[#070707] mb-8"
                initial={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
                whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                viewport={{ once: true }}
                transition={{ duration: 0.4 }}
              >
                Related Articles
              </motion.h2>
              <motion.div
                className="grid md:grid-cols-3 gap-6"
                initial={shouldAnimate ? "hidden" : undefined}
                whileInView={shouldAnimate ? "visible" : undefined}
                viewport={{ once: true, amount: 0.1 }}
                variants={staggerContainer}
              >
                {relatedPosts.map((relatedPost) => (
                  <motion.div key={relatedPost.slug} variants={cardReveal}>
                    <Link
                      href={`/blog/${relatedPost.slug}`}
                      className="group block glass-content-card p-6 hover:shadow-lg transition-all duration-300"
                    >
                      <div className="flex items-center gap-3 mb-3">
                        <Badge
                          variant="outline"
                          className="text-[#6900FF] border-[#6900FF]/30 text-xs"
                        >
                          {relatedPost.category || "General"}
                        </Badge>
                        <span className="text-xs text-[#1a1a1a]/50 flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {relatedPost.reading_time || 3} min read
                        </span>
                      </div>
                      <h3 className="font-heading font-semibold text-lg text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors line-clamp-2">
                        {relatedPost.title}
                      </h3>
                      <p className="text-[#1a1a1a]/60 text-sm line-clamp-2 mb-4">
                        {relatedPost.excerpt}
                      </p>
                      <span className="text-[#CB0000] text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                        Read More
                        <ArrowRight className="w-4 h-4" />
                      </span>
                    </Link>
                  </motion.div>
                ))}
              </motion.div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
