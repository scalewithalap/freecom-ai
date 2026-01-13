"use client";

import { useEffect, useState, useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Loader2, BookOpen, ClipboardList } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageHeader } from "@/components/layout/PageHeader";
import {
  HeroOrbs,
  MinimalOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";
import { ArticleCard } from "@/components/blog/ArticleCard";
import { siteConfig } from "@/lib/site-config";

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
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-us-primary mx-auto mb-4" />
              <p className="text-(--us-body)/60">Loading articles...</p>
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
      <main className="pb-10 min-h-screen glass-page-section">
        {/* Gradient Orbs Background */}
        <HeroOrbs />

        {/* Page Header */}
        <PageHeader
          icon={BookOpen}
          title={siteConfig.name}
          gradientTitle="Blog"
          subtitle="Actionable insights on building, launching, and scaling digital products."
          badge={{
            icon: ClipboardList,
            text: posts.length === 1 ? "1 Article" : `${posts.length} Articles`,
            variant: "green",
          }}
          showSearch={true}
          searchPlaceholder="Search through the blog for articles..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
          showViewToggle={true}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />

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
                <div className="w-16 h-16 rounded-full bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
                  <BookOpen className="w-8 h-8 text-(--us-body)/30" />
                </div>
                <p className="text-(--us-body)/60 text-lg">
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
                    className="font-heading font-bold text-2xl text-us-headline mb-8"
                    initial={shouldAnimate ? { opacity: 0, y: 10 } : undefined}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                    transition={{ duration: 0.4 }}
                  >
                    Featured Articles
                  </motion.h2>
                  <motion.div
                    className={
                      viewMode === "grid"
                        ? "grid md:grid-cols-3 gap-8"
                        : "space-y-4"
                    }
                    initial={shouldAnimate ? "hidden" : undefined}
                    animate={shouldAnimate ? "visible" : undefined}
                    variants={staggerContainer}
                  >
                    {featuredPosts.map((post) => (
                      <motion.div key={post.slug} variants={cardReveal}>
                        <ArticleCard
                          post={post}
                          viewMode={viewMode}
                          categoryMap={categoryMap}
                          showFeaturedBadge={true}
                        />
                      </motion.div>
                    ))}
                  </motion.div>
                </section>
              )}

              {/* All Posts */}
              {regularPosts.length > 0 && (
                <section>
                  <motion.h2
                    className="font-heading font-bold text-2xl text-us-headline mb-8"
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
                  <motion.div
                    className={
                      viewMode === "grid"
                        ? "grid md:grid-cols-3 gap-8"
                        : "space-y-4"
                    }
                    initial={shouldAnimate ? "hidden" : undefined}
                    animate={shouldAnimate ? "visible" : undefined}
                    variants={staggerContainer}
                  >
                    {regularPosts.map((post) => (
                      <motion.div key={post.slug} variants={cardReveal}>
                        <ArticleCard
                          post={post}
                          viewMode={viewMode}
                          categoryMap={categoryMap}
                          showFeaturedBadge={false}
                        />
                      </motion.div>
                    ))}
                  </motion.div>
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
