"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  featured_image: string | null;
  category: string | null;
  published_at: string;
  reading_time?: number;
}

interface RelatedPostsProps {
  currentPostId: string;
  category: string | null;
  tags?: string[];
  limit?: number;
}

function calculateReadTime(content: string | null): number {
  if (!content) return 3;
  const words = content.replace(/<[^>]*>/g, "").split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

export function RelatedPosts({
  currentPostId,
  category,
  tags = [],
  limit = 3,
}: RelatedPostsProps) {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchRelated() {
      try {
        const params = new URLSearchParams();
        if (category) params.set("category", category);
        if (tags.length > 0) params.set("tags", tags.join(","));
        params.set("limit", String(limit + 1)); // Fetch extra to filter out current

        const res = await fetch(`/api/blog?${params.toString()}`);
        const data = await res.json();

        // Filter out current post
        const filtered = (data.posts || [])
          .filter((p: BlogPost) => p.id !== currentPostId)
          .slice(0, limit);

        setPosts(filtered);
      } catch (error) {
        console.error("Error fetching related posts:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchRelated();
  }, [currentPostId, category, tags, limit]);

  if (loading || posts.length === 0) {
    return null;
  }

  return (
    <div className="mt-12 pt-8 border-t border-gray-200">
      <h3 className="font-heading text-xl font-bold text-[#070707] mb-6 flex items-center gap-3">
        <span className="w-1.5 h-6 bg-[#CB0000] rounded-full" />
        Related Articles
      </h3>
      <div className="grid md:grid-cols-3 gap-6">
        {posts.map((post) => (
          <Link
            key={post.id}
            href={`/blog/${post.slug}`}
            className="group bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all"
          >
            <div className="relative aspect-video bg-gray-100">
              {post.featured_image ? (
                <Image
                  src={post.featured_image}
                  alt={post.title}
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <FileText className="w-10 h-10 text-gray-300" />
                </div>
              )}
            </div>
            <div className="p-4">
              {post.category && (
                <Badge variant="secondary" className="mb-2 text-xs">
                  {post.category}
                </Badge>
              )}
              <h4 className="font-heading font-bold text-[#070707] group-hover:text-[#CB0000] transition-colors line-clamp-2 text-sm">
                {post.title}
              </h4>
              <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
                <Clock className="w-3 h-3" />
                <span>
                  {post.reading_time || calculateReadTime(post.excerpt)} min
                  read
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
