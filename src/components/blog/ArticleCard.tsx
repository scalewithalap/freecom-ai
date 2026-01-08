"use client";

import Link from "next/link";
import Image from "next/image";
import { Clock, User, CalendarIcon, Package, ArrowRight } from "lucide-react";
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

interface ArticleCardProps {
  /** Blog post data */
  post: BlogPost;
  /** View mode: grid (default card) or list (horizontal card) */
  viewMode?: "grid" | "list";
  /** Map of category IDs to display names */
  categoryMap?: Record<string, string>;
  /** Whether to show featured badge */
  showFeaturedBadge?: boolean;
}

// Calculate read time from content (approx 200 words per minute)
function calculateReadTime(content: string | null): string {
  if (!content) return "1 min read";
  const text = content.replace(/<[^>]*>/g, ""); // Strip HTML
  const words = text.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}

export function ArticleCard({
  post,
  viewMode = "grid",
  categoryMap = {},
  showFeaturedBadge = true,
}: ArticleCardProps) {
  const categoryLabel =
    categoryMap[post.category || "General Category"] || post.category;
  const formattedDate = new Date(post.published_at).toLocaleDateString(
    "en-US",
    {
      month: "short",
      day: "numeric",
      year: "numeric",
    }
  );
  const readTime = calculateReadTime(post.content);

  // ============================================
  // LIST VIEW LAYOUT
  // ============================================
  if (viewMode === "list") {
    return (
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
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <Package className="w-12 h-12 text-gray-300" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex justify-start items-center gap-2 mb-2">
              {post.is_featured && showFeaturedBadge && (
                <Badge className="bg-purple-600 text-white border-0 text-sm py-1 px-3">
                  Featured
                </Badge>
              )}
              {categoryLabel && (
                <Badge
                  variant="outline"
                  className="text-zh-primary border-zh-primary/30 capitalize text-sm"
                >
                  <Package className="w-4 h-4" />
                  {categoryLabel}
                </Badge>
              )}
            </div>
            <h3 className="font-heading font-bold text-2xl text-zh-headline mb-2 group-hover:text-purple-600 transition-colors">
              {post.title}
            </h3>
            <p className="text-(--zh-body)/70 line-clamp-2">{post.excerpt}</p>
          </div>

          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
            <div className="flex items-center gap-3 text-sm text-(--zh-body)/60">
              <span className="flex items-center gap-1">
                <User className="w-4 h-4" />
                {post.author}
              </span>
              <span className="text-gray-400">•</span>
              <span className="flex items-center gap-1">
                <CalendarIcon className="w-4 h-4" />
                {formattedDate}
              </span>
              <span className="text-gray-400">•</span>
              <span className="flex items-center gap-1">
                <Clock className="w-4 h-4" />
                {readTime}
              </span>
            </div>
            <span className="flex items-center gap-1 text-zh-primary font-semibold group-hover:gap-2 transition-all">
              Read More
              <ArrowRight className="w-4 h-4" />
            </span>
          </div>
        </div>
      </Link>
    );
  }

  // ============================================
  // GRID VIEW LAYOUT (DEFAULT)
  // ============================================
  return (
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
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Package className="w-16 h-16 text-gray-300" />
          </div>
        )}
        {post.is_featured && showFeaturedBadge && (
          <Badge className="absolute top-4 left-4 bg-purple-600 text-white border-0 text-sm py-1 px-3">
            Featured
          </Badge>
        )}
      </div>

      {/* Content */}
      <div className="p-5">
        {categoryLabel && (
          <Badge
            variant="outline"
            className="text-zh-primary border-zh-primary/30 capitalize text-sm mb-3"
          >
            <Package className="w-5 h-5" />
            {categoryLabel}
          </Badge>
        )}

        <h3 className="font-heading font-bold text-xl text-zh-headline mb-2 group-hover:text-purple-600 transition-colors">
          {post.title}
        </h3>
        <p className="text-(--zh-body)/70 line-clamp-2">{post.excerpt}</p>

        <div className="flex items-center gap-3 mt-4 text-sm text-(--zh-body)/60">
          <span className="flex items-center gap-1">
            <User className="w-4 h-4" />
            {post.author}
          </span>
          <span className="text-gray-400">•</span>
          <span className="flex items-center gap-1">
            <CalendarIcon className="w-4 h-4" />
            {formattedDate}
          </span>
          <span className="text-gray-400">•</span>
          <span className="flex items-center gap-1">
            <Clock className="w-4 h-4" />
            {readTime}
          </span>
        </div>
      </div>
    </Link>
  );
}
