"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ArrowRight, Loader2, Tag } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Badge } from "@/components/ui/badge";
import { TagCloud } from "@/components/blog/TagCloud";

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
      <main className="pt-24 pb-20">
        {/* Page Header */}
        <div className="bg-linear-to-b from-gray-50 to-white py-12">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
            <Link
              href="/blog"
              className="inline-flex items-center text-gray-500 hover:text-[#CB0000] mb-6 transition-colors"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Blog
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-[#CB0000]/10 rounded-xl flex items-center justify-center">
                <Tag className="w-6 h-6 text-[#CB0000]" />
              </div>
              <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                #{decodedTag}
              </h1>
            </div>
            <p className="text-gray-600 text-lg">
              {posts.length} article{posts.length !== 1 ? "s" : ""} tagged with
              &quot;{decodedTag}&quot;
            </p>
          </div>
        </div>

        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid lg:grid-cols-[1fr_300px] gap-12">
            {/* Posts Grid */}
            <div>
              {loading ? (
                <div className="flex items-center justify-center py-20">
                  <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
                </div>
              ) : posts.length === 0 ? (
                <div className="text-center py-20">
                  <p className="text-gray-500 text-lg">
                    No posts found with this tag.
                  </p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 gap-6">
                  {posts.map((post) => (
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
                          {post.reading_time ||
                            calculateReadTime(post.excerpt)}{" "}
                          min read
                        </span>
                      </div>
                      <h2 className="font-heading font-semibold text-lg text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors line-clamp-2">
                        {post.title}
                      </h2>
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
              )}
            </div>

            {/* Sidebar */}
            <aside className="space-y-6">
              <TagCloud />
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
