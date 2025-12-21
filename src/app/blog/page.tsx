"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Clock, User, Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";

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
        <main className="pt-24 pb-20 min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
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
        <div className="bg-gradient-to-b from-gray-50 to-white py-16">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-heading text-4xl md:text-5xl font-bold text-[#070707] mb-4">
              Zero Headache Blog
            </h1>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              Actionable insights on building, launching, and scaling digital
              products. No fluff, just execution.
            </p>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {posts.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-500 text-lg">
                No blog posts yet. Check back soon!
              </p>
            </div>
          ) : (
            <>
              {/* Featured Posts */}
              {featuredPosts.length > 0 && (
                <section className="mb-16">
                  <h2 className="font-heading font-bold text-2xl text-[#070707] mb-8">
                    Featured Articles
                  </h2>
                  <div className="grid md:grid-cols-2 gap-8">
                    {featuredPosts.map((post) => (
                      <Link
                        key={post.slug}
                        href={`/blog/${post.slug}`}
                        className="group block bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-xl transition-all duration-300"
                      >
                        {/* Image */}
                        <div className="aspect-[16/9] bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden">
                          {post.featured_image ? (
                            <Image
                              src={post.featured_image}
                              alt={post.title}
                              fill
                              sizes="(max-width: 768px) 100vw, 50vw"
                              className="object-cover"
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
                            <span className="text-sm text-gray-500 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {calculateReadTime(post.content)}
                            </span>
                          </div>
                          <h3 className="font-heading font-bold text-xl text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors">
                            {post.title}
                          </h3>
                          <p className="text-gray-600 line-clamp-2">
                            {post.excerpt}
                          </p>
                          <div className="flex items-center gap-2 mt-4 text-sm text-gray-500">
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
                    ))}
                  </div>
                </section>
              )}

              {/* All Posts */}
              {regularPosts.length > 0 && (
                <section>
                  <h2 className="font-heading font-bold text-2xl text-[#070707] mb-8">
                    {featuredPosts.length > 0
                      ? "All Articles"
                      : "Latest Articles"}
                  </h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {regularPosts.map((post) => (
                      <Link
                        key={post.slug}
                        href={`/blog/${post.slug}`}
                        className="group block bg-white rounded-xl border border-gray-100 p-6 hover:shadow-lg transition-all duration-300"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <Badge
                            variant="outline"
                            className="text-[#6900FF] border-[#6900FF]/30 text-xs"
                          >
                            {post.category || "General"}
                          </Badge>
                          <span className="text-xs text-gray-500 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {calculateReadTime(post.content)}
                          </span>
                        </div>
                        <h3 className="font-heading font-semibold text-lg text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="text-gray-600 text-sm line-clamp-2 mb-4">
                          {post.excerpt}
                        </p>
                        <span className="text-[#CB0000] text-sm font-medium flex items-center gap-1 group-hover:gap-2 transition-all">
                          Read More
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </Link>
                    ))}
                  </div>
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
