"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  Clock,
  User,
  Loader2,
  BookOpen,
  CalendarIcon,
  Package,
  Search,
  LayoutGrid,
  List,
  ClipboardList,
  ArrowBigRight,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    async function fetchPosts() {
      try {
        const res = await fetch("/api/blog");
        if (res.ok) {
          const data = await res.json();
          setPosts(data.posts || []);
          setCategoryMap(data.categoryMap || {});
        }
      } catch (error) {
        console.error("Error fetching posts:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchPosts();
  }, []);

  // Filter posts by search query
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) return posts;
    const query = searchQuery.toLowerCase();
    return posts.filter(
      (post) =>
        post.title.toLowerCase().includes(query) ||
        post.excerpt?.toLowerCase().includes(query) ||
        post.author.toLowerCase().includes(query) ||
        post.category?.toLowerCase().includes(query)
    );
  }, [posts, searchQuery]);

  const featuredPosts = filteredPosts.filter((p) => p.is_featured);
  const regularPosts = filteredPosts.filter((p) => !p.is_featured);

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
      <main className="pt-25 pb-10 min-h-screen glass-page-section">
        {/* Gradient Orbs Background */}
        <HeroOrbs />

        {/* Page Header - Matching Bundles Style */}
        <div className="relative z-10 glass-hero-section px-4 sm:px-6 py-2">
          <motion.div
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="glass-content-card w-[95%] mx-4 sm:mx-6 lg:mx-8 mt-4 mb-4 rounded-2xl max-w-[1440px] xl:mx-auto">
              <div className="p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-[#CB0000]" />
                      </div>
                      <h1 className="gradient-text font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                        Zero Headache Blog
                      </h1>
                      {/* Posts Count Badge */}
                      <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2">
                        <div className="flex items-center gap-2">
                          <ClipboardList className="w-5 h-5 text-green-600" />
                          <span className="text-green-700 font-semibold">
                            {posts.length == 1
                              ? "1 Article"
                              : `${posts.length} Articles`}
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 mt-1">
                      Actionable insights on building, launching, and scaling
                      digital products.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Search Box */}
                    <div className="relative w-full md:w-85">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Search through the blog for articles..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 bg-gray-50 border-gray-200"
                      />
                    </div>

                    {/* View Toggle */}
                    <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
                      <button
                        onClick={() => setViewMode("grid")}
                        className={`p-2 rounded-md transition-colors ${
                          viewMode === "grid"
                            ? "bg-white text-[#070707] shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        aria-label="Grid view"
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setViewMode("list")}
                        className={`p-2 rounded-md transition-colors ${
                          viewMode === "list"
                            ? "bg-white text-[#070707] shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        aria-label="List view"
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        <div className="relative z-10 max-w-[1440px] mx-auto w-[95%] px-5 pt-2 pb-8">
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
                <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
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
                    initial={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                    transition={{ duration: 0.4 }}
                  >
                    Featured Articles
                  </motion.h2>
                  {viewMode === "grid" ? (
                    <motion.div
                      className="grid md:grid-cols-3 gap-8"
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
                              <Badge className="absolute top-4 left-4 bg-purple-600 text-white border-0 text-sm py-1 px-3">
                                Featured
                              </Badge>
                            </div>
                            <div className="p-5">
                              <Badge
                                variant="outline"
                                className="text-[#cb0000] border-[#cb0000]/30 capitalize text-sm mb-3"
                              >
                                <Package className="w-5 h-5" />
                                {categoryMap[
                                  post.category || "General Category"
                                ] || post.category}
                              </Badge>

                              <h3 className="font-heading font-bold text-xl text-[#070707] mb-2 group-hover:text-purple-600 transition-colors">
                                {post.title}
                              </h3>
                              <p className="text-[#1a1a1a]/70 line-clamp-2">
                                {post.excerpt}
                              </p>
                              <div className="flex items-center gap-3 mt-4 text-sm text-[#1a1a1a]/60">
                                <span className="flex items-center gap-1">
                                  <User className="w-4 h-4" />
                                  {post.author}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <CalendarIcon className="w-4 h-4" />
                                  {new Date(
                                    post.published_at
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {calculateReadTime(post.content)}
                                </span>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </motion.div>
                  ) : (
                    /* List View */
                    <motion.div
                      className="space-y-4"
                      initial={shouldAnimate ? "hidden" : undefined}
                      animate={shouldAnimate ? "visible" : undefined}
                      variants={staggerContainer}
                    >
                      {featuredPosts.map((post) => (
                        <motion.div key={post.slug} variants={cardReveal}>
                          <Link
                            href={`/blog/${post.slug}`}
                            className="group flex glass-feature-card overflow-hidden hover:shadow-xl transition-all duration-300"
                          >
                            {/* Image */}
                            <div className="relative w-56 shrink-0 bg-linear-to-br from-gray-100 to-gray-200">
                              {post.featured_image ? (
                                <Image
                                  src={post.featured_image}
                                  alt={post.title}
                                  fill
                                  sizes="224px"
                                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : null}
                            </div>
                            <div className="p-5 flex-1">
                              <div className="flex justify-start items-center gap-2 mb-2">
                                <Badge className="bg-purple-600 text-white border-0 text-sm py-1 px-3">
                                  Featured
                                </Badge>
                                <Badge
                                  variant="outline"
                                  className="text-[#cb0000] border-[#cb0000]/30 capitalize text-sm"
                                >
                                  <Package className="w-4 h-4" />
                                  {categoryMap[
                                    post.category || "General Category"
                                  ] || post.category}
                                </Badge>
                              </div>
                              <h3 className="font-heading font-bold text-xl text-[#070707] mb-2 group-hover:text-purple-600 transition-colors">
                                {post.title}
                              </h3>
                              <p className="text-[#1a1a1a]/70 text-sm line-clamp-2 mb-3">
                                {post.excerpt}
                              </p>
                              <div className="flex items-center gap-3 text-sm text-[#1a1a1a]/60">
                                <span className="flex items-center gap-1">
                                  <User className="w-4 h-4" />
                                  {post.author}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <CalendarIcon className="w-4 h-4" />
                                  {new Date(
                                    post.published_at
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {calculateReadTime(post.content)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center mr-6 hover:font-semibold text-[#cb0000] hover:text-purple-600/80 transition-colors">
                              <Link
                                href={`/blog/${post.slug}`}
                                className="flex items-center group"
                              >
                                Read More
                                <ArrowBigRight className="w-4 h-4 ml-1 translate-x-0 group-hover:translate-x-1 transition-all" />
                              </Link>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </section>
              )}

              {/* All Posts */}
              {regularPosts.length > 0 && (
                <section>
                  <motion.h2
                    className="font-heading font-bold text-2xl text-[#070707] mb-8"
                    initial={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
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
                  {viewMode === "grid" ? (
                    <motion.div
                      className="grid md:grid-cols-3 gap-8"
                      initial={shouldAnimate ? "hidden" : undefined}
                      animate={shouldAnimate ? "visible" : undefined}
                      variants={staggerContainer}
                    >
                      {regularPosts.map((post) => (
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
                            </div>
                            <div className="p-5">
                              <Badge
                                variant="outline"
                                className="text-[#cb0000] border-[#cb0000]/30 capitalize text-sm mb-3"
                              >
                                <Package className="w-5 h-5" />
                                {categoryMap[
                                  post.category || "General Category"
                                ] || post.category}
                              </Badge>

                              <h3 className="font-heading font-bold text-xl text-[#070707] mb-2 group-hover:text-purple-600 transition-colors">
                                {post.title}
                              </h3>
                              <p className="text-[#1a1a1a]/70 line-clamp-2">
                                {post.excerpt}
                              </p>
                              <div className="flex items-center gap-3 mt-4 text-sm text-[#1a1a1a]/60">
                                <span className="flex items-center gap-1">
                                  <User className="w-4 h-4" />
                                  {post.author}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <CalendarIcon className="w-4 h-4" />
                                  {new Date(
                                    post.published_at
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {calculateReadTime(post.content)}
                                </span>
                              </div>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </motion.div>
                  ) : (
                    /* List View */
                    <motion.div
                      className="space-y-4"
                      initial={shouldAnimate ? "hidden" : undefined}
                      animate={shouldAnimate ? "visible" : undefined}
                      variants={staggerContainer}
                    >
                      {regularPosts.map((post) => (
                        <motion.div key={post.slug} variants={cardReveal}>
                          <Link
                            href={`/blog/${post.slug}`}
                            className="group flex glass-feature-card overflow-hidden hover:shadow-xl transition-all duration-300"
                          >
                            {/* Image */}
                            <div className="relative w-56 shrink-0 bg-linear-to-br from-gray-100 to-gray-200">
                              {post.featured_image ? (
                                <Image
                                  src={post.featured_image}
                                  alt={post.title}
                                  fill
                                  sizes="224px"
                                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : null}
                            </div>
                            <div className="p-5 flex-1">
                              <Badge
                                variant="outline"
                                className="text-[#cb0000] border-[#cb0000]/30 capitalize text-sm mb-2"
                              >
                                <Package className="w-4 h-4" />
                                {categoryMap[
                                  post.category || "General Category"
                                ] || post.category}
                              </Badge>
                              <h3 className="font-heading font-bold text-xl text-[#070707] mb-2 group-hover:text-purple-600 transition-colors">
                                {post.title}
                              </h3>
                              <p className="text-[#1a1a1a]/70 text-sm line-clamp-2 mb-3">
                                {post.excerpt}
                              </p>
                              <div className="flex items-center gap-3 text-sm text-[#1a1a1a]/60">
                                <span className="flex items-center gap-1">
                                  <User className="w-4 h-4" />
                                  {post.author}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <CalendarIcon className="w-4 h-4" />
                                  {new Date(
                                    post.published_at
                                  ).toLocaleDateString("en-US", {
                                    month: "short",
                                    day: "numeric",
                                    year: "numeric",
                                  })}
                                </span>
                                <span className="text-gray-400">•</span>
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {calculateReadTime(post.content)}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center mr-6 hover:font-semibold text-[#cb0000] hover:text-purple-600/80 transition-colors">
                              <Link
                                href={`/blog/${post.slug}`}
                                className="flex items-center group"
                              >
                                Read More
                                <ArrowBigRight className="w-4 h-4 ml-1 translate-x-0 group-hover:translate-x-1 transition-all" />
                              </Link>
                            </div>
                          </Link>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
