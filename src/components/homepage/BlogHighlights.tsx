"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Calendar, ArrowRight, Clock, BookOpen, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { staggerContainer, cardReveal } from "./AnimationVariants";
import { siteConfig } from "@/lib/site-config";

interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  featured_image: string | null;
  category: string;
  reading_time: number;
  published_at: string;
  author: {
    name: string;
    avatar: string | null;
  };
}

// Fallback blog posts for when API is unavailable
const fallbackPosts: BlogPost[] = [
  {
    slug: "productivity-systems-entrepreneurs",
    title: "5 Productivity Systems Every Entrepreneur Needs",
    excerpt:
      "Discover the battle-tested productivity frameworks that successful entrepreneurs use to maximize their output and minimize stress.",
    featured_image: null,
    category: "Productivity",
    reading_time: 7,
    published_at: new Date().toISOString(),
    author: { name: `${siteConfig.teamName}`, avatar: null },
  },
  {
    slug: "scaling-digital-business",
    title: "How to Scale Your Digital Business in 2024",
    excerpt:
      "Learn the key strategies and tools needed to take your online business to the next level without burning out.",
    featured_image: null,
    category: "Growth",
    reading_time: 9,
    published_at: new Date().toISOString(),
    author: { name: `${siteConfig.teamName}`, avatar: null },
  },
  {
    slug: "automation-tools-solopreneurs",
    title: "Top Automation Tools for Solopreneurs",
    excerpt:
      "The best automation tools that will help you save hours every week and focus on what really matters.",
    featured_image: null,
    category: "Tools",
    reading_time: 6,
    published_at: new Date().toISOString(),
    author: { name: `${siteConfig.teamName}`, avatar: null },
  },
];

export function BlogHighlights() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setIsMounted(true);
    fetchPosts();
  }, []);

  const fetchPosts = async () => {
    try {
      const res = await fetch("/api/blog?limit=3&featured=true");
      if (res.ok) {
        const data = await res.json();
        if (data.posts && data.posts.length > 0) {
          setPosts(data.posts);
        } else {
          setPosts(fallbackPosts);
        }
      } else {
        setPosts(fallbackPosts);
      }
    } catch (error) {
      console.error("Error fetching blog posts:", error);
      setPosts(fallbackPosts);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const shouldAnimate = isMounted && !prefersReducedMotion;

  return (
    <section
      className="py-20 md:py-28 section-pastel-gradient"
      aria-label="Blog highlights"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-us-headline/10 text-us-headline text-sm font-semibold mb-4">
            <BookOpen className="w-4 h-4" />
            From the Blog
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-us-headline mb-6">
            Insights & Resources
          </h2>
          <p className="text-lg text-(--us-body)/70">
            Expert tips, strategies, and insights to help you grow your business
            and work smarter.
          </p>
        </motion.div>

        {/* Blog Posts Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
          </div>
        ) : (
          <motion.div
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {posts.map((post) => (
              <motion.article key={post.slug} variants={cardReveal}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="group block glass-card-strong rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 h-full"
                >
                  {/* Image */}
                  <div className="relative aspect-16/10 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
                    {/* Category Badge */}
                    <Badge className="absolute top-4 left-4 z-10 bg-white/90 backdrop-blur-sm text-us-headline border-0 font-medium">
                      {post.category}
                    </Badge>

                    {post.featured_image ? (
                      <Image
                        src={post.featured_image}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-us-primary/5 via-purple-600/5 to-[#F5A623]/5">
                        <BookOpen className="w-16 h-16 text-gray-200" />
                      </div>
                    )}

                    {/* Gradient Overlay on Hover */}
                    <div className="absolute inset-0 bg-linear-to-t from-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </div>

                  {/* Content */}
                  <div className="p-6 flex flex-col flex-1">
                    {/* Meta */}
                    <div className="flex items-center gap-4 text-sm text-(--us-body)/50 mb-3">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-4 h-4" />
                        {formatDate(post.published_at)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {post.reading_time} min read
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className="font-heading text-lg font-bold text-us-headline mb-3 group-hover:text-us-primary transition-colors line-clamp-2">
                      {post.title}
                    </h3>

                    {/* Excerpt */}
                    <p className="text-sm text-(--us-body)/60 line-clamp-3 mb-4 flex-1">
                      {post.excerpt}
                    </p>

                    {/* Read More */}
                    <span className="text-sm text-purple-600 font-semibold inline-flex items-center gap-1 group-hover:gap-2 transition-all">
                      Read Article
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </div>
                </Link>
              </motion.article>
            ))}
          </motion.div>
        )}

        {/* View All CTA */}
        <motion.div
          className="text-center mt-12"
          initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.3 }}
        >
          <Link href="/blog">
            <Button
              variant="outline"
              size="lg"
              className="border-2 border-us-headline text-us-headline hover:bg-us-headline hover:text-white font-bold px-8 py-6 rounded-full group"
            >
              View All Posts
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
