"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Clock,
  User,
  Loader2,
  BookOpen,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import {
  HeroOrbs,
  MinimalOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  featured_image: string | null;
  category: string | null;
  author: string;
  is_featured: boolean;
  published_at: string;
}

// Calculate read time from content (approx 200 words per minute)
function calculateReadTime(content: string | null): string {
  if (!content) return "1 min read";
  const text = content.replace(/<[^>]*>/g, ""); // Strip HTML
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export default function BlogPage() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPosts() {
      try {
        const res = await fetch("/api/blog");
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts || []);
        }
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchPosts();
  }, []);

  const featuredPosts = posts.filter((p) => p.is_featured);
  const regularPosts = posts.filter((p) => !p.is_featured);

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-[#CB0000] mx-auto mb-4" />
              <p className="text-[#1a1a1a]/60">Loading articles...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pt-24 pb-20">
        {/* Page Header */}
        <section className="glass-hero-section py-16 relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <motion.div
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 glass-card px-4 py-2 rounded-full mb-6">
                <BookOpen className="w-4 h-4 text-[#CB0000]" />
                <span className="text-[#070707] text-sm font-medium">
                  Insights & Strategies
                </span>
              </div>
              <h1 className="font-heading text-4xl md:text-5xl font-bold text-[#070707] mb-4">
                Zero Headache <span className="gradient-text">Blog</span>
              </h1>
              <p className="text-[#1a1a1a]/70 text-lg max-w-2xl mx-auto">
                Actionable insights on building, launching, and scaling digital
                products. No fluff, just execution.
              </p>
            </motion.div>
          </div>
        </section>

        <section className="glass-page-section py-12 relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            {posts.length === 0 ? (
              <div className="text-center py-20">
                <motion.div
                  className="glass-content-card p-12 max-w-md mx-auto"
                  initial={
                    shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined
                  }
                  animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
                  transition={{ duration: 0.4 }}
                >
                  <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-6">
                    <BookOpen className="w-8 h-8 text-[#1a1a1a]/30" />
                  </div>
                  <p className="text-[#1a1a1a]/60 text-lg">
                    No blog posts yet. Check back soon!
                  </p>
                </motion.div>
              </div>
            ) : (
              <>
                {/* Featured Posts */}
                {featuredPosts.length > 0 && (
                  <section className="mb-16">
                    <motion.h2
                      className="font-heading font-bold text-2xl text-[#070707] mb-8"
                      initial={
                        shouldAnimate ? { opacity: 0, y: 10 } : undefined
                      }
                      animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                      transition={{ duration: 0.4 }}
                    >
                      Featured Articles
                    </motion.h2>
                    <motion.div
                      className="grid md:grid-cols-2 gap-8"
                      initial={shouldAnimate ? "hidden" : undefined}
                      animate={shouldAnimate ? "visible" : undefined}
                      variants={staggerContainer}
                    >
                      {featuredPosts.map((post) => (
                        <motion.div key={post.slug} variants={cardReveal}>
                          <Link
                            href={`/blog/${post.slug}`}
                            className="group block glass-feature-card overflow-hidden hover:shadow-xl transition-all duration-300"
                          >
                            {/* Image */}
                            <div className="aspect-video bg-linear-to-br from-gray-100 to-gray-200 relative overflow-hidden">
                              {post.featured_image ? (
                                <Image
                                  src={post.featured_image}
                                  alt={post.title}
                                  fill
                                  sizes="(max-width: 768px) 100vw, 50vw"
                                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : null}
                              <Badge className="absolute top-4 left-4 bg-[#CB0000] text-white border-0">
                                Featured
                              </Badge>
                            </div>
                            <div className="p-6">
                              <div className="flex items-center gap-3 mb-3">
                                <Badge
                                  variant="outline"
                                  className="text-[#6900FF] border-[#6900FF]/30"
                                >
                                  {post.category || "General"}
                                </Badge>
                                <span className="text-sm text-[#1a1a1a]/50 flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {calculateReadTime(post.content)}
                                </span>
                              </div>
                              <h3 className="font-heading font-bold text-xl text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors">
                                {post.title}
                              </h3>
                              <p className="text-[#1a1a1a]/70 line-clamp-2">
                                {post.excerpt}
                              </p>
                              <div className="flex items-center gap-2 mt-4 text-sm text-[#1a1a1a]/50">
                                <User className="w-4 h-4" />
                                {post.author}
                                <span className="text-gray-300">•</span>
                                {new Date(post.published_at).toLocaleDateString(
                                  "en-US",
                                  {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  }
                                )}
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </motion.div>
                  </section>
                )}

                {/* All Posts */}
                {regularPosts.length > 0 && (
                  <section>
                    <motion.h2
                      className="font-heading font-bold text-2xl text-[#070707] mb-8"
                      initial={
                        shouldAnimate ? { opacity: 0, y: 10 } : undefined
                      }
                      whileInView={
                        shouldAnimate ? { opacity: 1, y: 0 } : undefined
                      }
                      viewport={{ once: true }}
                      transition={{ duration: 0.4 }}
                    >
                      {featuredPosts.length > 0
                        ? "All Articles"
                        : "Latest Articles"}
                    </motion.h2>
                    <motion.div
                      className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
                      initial={shouldAnimate ? "hidden" : undefined}
                      whileInView={shouldAnimate ? "visible" : undefined}
                      viewport={{ once: true, amount: 0.1 }}
                      variants={staggerContainer}
                    >
                      {regularPosts.map((post) => (
                        <motion.div key={post.slug} variants={cardReveal}>
                          <Link
                            href={`/blog/${post.slug}`}
                            className="group block glass-content-card p-6 hover:shadow-lg transition-all duration-300"
                          >
                            <div className="flex items-center gap-3 mb-3">
                              <Badge
                                variant="outline"
                                className="text-[#6900FF] border-[#6900FF]/30 text-xs"
                              >
                                {post.category || "General"}
                              </Badge>
                              <span className="text-xs text-[#1a1a1a]/50 flex items-center gap-1">
                                <Clock className="w-3 h-3" />
                                {calculateReadTime(post.content)}
                              </span>
                            </div>
                            <h3 className="font-heading font-semibold text-lg text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors line-clamp-2">
                              {post.title}
                            </h3>
                            <p className="text-[#1a1a1a]/60 text-sm line-clamp-2 mb-4">
                              {post.excerpt}
                            </p>
                            <span className="text-[#CB0000] text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                              Read More
                              <ArrowRight className="w-4 h-4" />
                            </span>
                          </Link>
                        </motion.div>
                      ))}
                    </motion.div>
                  </section>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
