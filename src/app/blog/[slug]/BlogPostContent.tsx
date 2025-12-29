"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ShareButtons,
  TableOfContents,
  extractTableOfContents,
  addHeadingIds,
} from "@/components/blog/BlogPostClient";

interface BlogPostContentProps {
  content: string;
  tags: string[];
  postTitle: string;
  postSlug: string;
  showShareOnly?: boolean;
  showTocOnly?: boolean;
}

export function BlogPostContent({
  content,
  tags,
  postTitle,
  postSlug,
  showShareOnly = false,
  showTocOnly = false,
}: BlogPostContentProps) {
  // Use state for URL to avoid hydration mismatch
  // Start with relative path (same on server and client)
  const [currentUrl, setCurrentUrl] = useState(`/blog/${postSlug}`);

  // Update to full URL after client mount
  useEffect(() => {
    setCurrentUrl(`${window.location.origin}/blog/${postSlug}`);
  }, [postSlug]);

  // Extract TOC items from content - only on client
  const [tocItems, setTocItems] = useState<
    { id: string; text: string; level: number }[]
  >([]);

  useEffect(() => {
    if (content) {
      setTocItems(extractTableOfContents(content));
    }
  }, [content]);

  // Process content to add heading IDs - only on client
  const [processedContent, setProcessedContent] = useState(content);

  useEffect(() => {
    if (content) {
      setProcessedContent(addHeadingIds(content));
    }
  }, [content]);

  // Render only share buttons (for hero section)
  if (showShareOnly) {
    return <ShareButtons url={currentUrl} title={postTitle} />;
  }

  // Render only TOC (for sidebar)
  if (showTocOnly) {
    if (tocItems.length === 0) return null;
    return <TableOfContents items={tocItems} />;
  }

  // Render full content with tags and share buttons at bottom
  return (
    <div className="space-y-8 w-full max-w-full">
      {/* Article Content */}
      <div
        className={`
    prose wrap-break-word max-w-full w-full
  `}
        dangerouslySetInnerHTML={{ __html: processedContent }}
      />

      {/* Bottom Tags & Share */}
      <div className="pt-8 border-t border-[#e5e5e5]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Tags */}
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/blog/tag/${encodeURIComponent(tag)}`}
                  className="px-3 py-1.5 rounded-full border border-[#e5e5e5] text-sm text-[#1a1a1a]/70 hover:border-[#CB0000] hover:text-[#CB0000] transition-colors"
                >
                  {tag}
                </Link>
              ))}
            </div>
          )}

          {/* Share Buttons */}
          <ShareButtons url={currentUrl} title={postTitle} />
        </div>
      </div>
    </div>
  );
}
