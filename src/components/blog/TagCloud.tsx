"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Tag } from "lucide-react";

interface TagData {
  tag: string;
  count: number;
}

export function TagCloud() {
  const [tags, setTags] = useState<TagData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchTags() {
      try {
        const res = await fetch("/api/blog/tags");
        if (res.ok) {
          const data = await res.json();
          setTags(data.tags || []);
        }
      } catch (error) {
        console.error("Error fetching tags:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchTags();
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-3">
        <div className="h-5 bg-gray-200 rounded w-24"></div>
        <div className="flex flex-wrap gap-2">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-7 bg-gray-200 rounded-full w-16"></div>
          ))}
        </div>
      </div>
    );
  }

  if (tags.length === 0) {
    return (
      <div className="text-center py-4">
        <Tag className="w-8 h-8 text-gray-300 mx-auto mb-2" />
        <p className="text-sm text-gray-400">No tags yet</p>
      </div>
    );
  }

  // Calculate font sizes based on count (relative sizing)
  const maxCount = Math.max(...tags.map((t) => t.count));
  const minCount = Math.min(...tags.map((t) => t.count));

  const getTagSize = (count: number): string => {
    if (maxCount === minCount) return "text-sm";
    const ratio = (count - minCount) / (maxCount - minCount);
    if (ratio > 0.7) return "text-base font-semibold";
    if (ratio > 0.4) return "text-sm font-medium";
    return "text-xs";
  };

  return (
    <div>
      <h3 className="font-heading font-bold text-lg text-zh-headline mb-4 flex items-center gap-2">
        <Tag className="w-5 h-5 text-purple-600" />
        Popular Tags
      </h3>
      <div className="flex flex-wrap gap-2">
        {tags.slice(0, 15).map((tagData) => (
          <Link
            key={tagData.tag}
            href={`/blog/tag/${encodeURIComponent(tagData.tag)}`}
            className={`
              inline-flex items-center gap-1 px-3 py-1.5 rounded-full
              bg-gray-100 text-(--zh-body)/70 
              hover:bg-purple-600/10 hover:text-purple-600 
              transition-colors duration-200
              ${getTagSize(tagData.count)}
            `}
          >
            #{tagData.tag}
            <span className="text-(--zh-body)/40 text-xs">
              ({tagData.count})
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
