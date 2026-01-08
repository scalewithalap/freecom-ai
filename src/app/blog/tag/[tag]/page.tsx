"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Clock,
  ArrowRight,
  Loader2,
  Tag as TagIcon,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { TagCloud } from "@/components/blog/TagCloud";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  category: string | null;
  author: string;
  published_at: string;
  reading_time?: number;
}

function calculateReadTime(content: string | null): number {
  if (!content) return 3;
  const words = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export default function TagPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = use(params);
  const decodedTag = decodeURIComponent(tag);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  useEffect(() => {
    async function fetchPosts() {
      try {
        const res = await fetch(
          `/api/blog?tags=${encodeURIComponent(decodedTag)}`
        );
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
  }, [decodedTag]);

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 glass-page-section relative">
        <HeroOrbs />
        {/* Page Header */}
        <div className="relative z-10 py-12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <Link
              href="/blog"
              className="inline-flex items-center text-(--zh-body)/60 hover:text-zh-primary mb-6 transition-colors group text-sm"
            >
              <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
              Back to Blog
            </Link>
            <motion.div
              className="flex items-center gap-3 mb-4"
              initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-12 h-12 bg-linear-to-br from-zh-primary/20 to-purple-600/20 rounded-xl flex items-center justify-center">
                <TagIcon className="w-6 h-6 text-zh-primary" />
              </div>
              <h1 className="font-heading text-3xl md:text-4xl font-bold text-zh-headline">
                #{decodedTag}
              </h1>
            </motion.div>
            <p className="text-(--zh-body)/60 text-lg">
              {posts.length} article{posts.length !== 1 ? "s" : ""} tagged with
              &quot;{decodedTag}&quot;
            </p>
          </div>
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid lg:grid-cols-[1fr_300px] gap-12">
            {/* Posts Grid */}
            <div>
              {loading ? (
                <div className="glass-content-card p-12 flex items-center justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-zh-primary" />
                </div>
              ) : posts.length === 0 ? (
                <div className="glass-content-card p-12 text-center">
                  <p className="text-(--zh-body)/60 text-lg">
                    No posts found with this tag.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {posts.map((post, index) => (
                    <motion.div
                      key={post.slug}
                      initial={
                        shouldAnimate ? { opacity: 0, y: 20 } : undefined
                      }
                      animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                      transition={{ duration: 0.4, delay: index * 0.1 }}
                    >
                      <Link
                        href={`/blog/${post.slug}`}
                        className="group block glass-content-card p-6 hover:shadow-lg transition-all duration-300"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <Badge
                            variant="outline"
                            className="text-purple-600 border-purple-600/30 text-xs"
                          >
                            {post.category || "General"}
                          </Badge>
                          <span className="text-xs text-(--zh-body)/50 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {post.reading_time ||
                              calculateReadTime(post.excerpt)}{" "}
                            min read
                          </span>
                        </div>
                        <h2 className="font-heading font-semibold text-lg text-zh-headline mb-2 group-hover:text-zh-primary transition-colors line-clamp-2">
                          {post.title}
                        </h2>
                        <p className="text-(--zh-body)/60 text-sm line-clamp-2 mb-4">
                          {post.excerpt}
                        </p>
                        <span className="text-zh-primary text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                          Read More
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Sidebar */}
            <aside className="space-y-6">
              <div className="glass-content-card p-6">
                <TagCloud />
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
