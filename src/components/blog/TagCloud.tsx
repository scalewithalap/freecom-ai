"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag, Loader2 } from "lucide-react";

interface TagCount {
  tag: string;
  count: number;
}

interface TagCloudProps {
  className?: string;
  maxTags?: number;
}

export function TagCloud({ className = "", maxTags = 20 }: TagCloudProps) {
  const [tags, setTags] = useState<TagCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTags() {
      try {
        const res = await fetch("/api/blog/tags");
        if (res.ok) {
          const data = await res.json();
          setTags(data.tags?.slice(0, maxTags) || []);
        }
      } catch (error) {
        console.error("Error fetching tags:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchTags();
  }, [maxTags]);

  if (loading) {
    return (
      <div className={`bg-gray-50 rounded-xl p-5 ${className}`}>
        <div className="flex items-center justify-center py-4">
          <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
        </div>
      </div>
    );
  }

  if (tags.length === 0) {
    return null;
  }

  // Calculate font sizes based on count
  const maxCount = Math.max(...tags.map((t) => t.count));
  const minCount = Math.min(...tags.map((t) => t.count));
  const range = maxCount - minCount || 1;

  const getSize = (count: number): string => {
    const normalized = (count - minCount) / range;
    if (normalized > 0.75) return "text-lg font-semibold";
    if (normalized > 0.5) return "text-base font-medium";
    if (normalized > 0.25) return "text-sm";
    return "text-xs";
  };

  return (
    <nav className={`bg-gray-50 rounded-xl p-5 ${className}`}>
      <h3 className="font-heading font-bold text-sm text-[#070707] mb-4 flex items-center gap-2">
        <Tag className="w-4 h-4" />
        Popular Topics
      </h3>
      <div className="flex flex-wrap gap-2">
        {tags.map((item) => (
          <Link
            key={item.tag}
            href={`/blog/tag/${encodeURIComponent(item.tag)}`}
            className={`inline-block px-3 py-1 bg-white border border-gray-200 rounded-full 
              hover:border-[#CB0000] hover:text-[#CB0000] transition-colors ${getSize(item.count)}`}
          >
            #{item.tag}
            <span className="ml-1 text-gray-400 text-xs">({item.count})</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
