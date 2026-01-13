"use client";

import { useState, useEffect } from "react";
import {
  ShareButtons,
  TableOfContents,
  extractTableOfContents,
  addHeadingIds,
} from "@/components/blog/BlogPostClient";
import Link from "next/link";
import { sanitizeRichContent } from "@/lib/sanitize";

interface BlogPostContentProps {
  content: string;
  tags: string[];
  postTitle: string;
  postSlug: string;
  category?: string;
  categorySlug?: string;
  showShareOnly?: boolean;
  showTocOnly?: boolean;
}

export function BlogPostContent({
  content,
  postTitle,
  postSlug,
  category,
  categorySlug,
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

  // Render full content with category and share buttons at bottom
  return (
    <div className="space-y-8 w-full max-w-full">
      {/* Article Content */}
      <div
        className={`
    prose wrap-break-word max-w-full w-full
  `}
        dangerouslySetInnerHTML={{
          __html: sanitizeRichContent(processedContent),
        }}
      />

      {/* Bottom Category & Share */}
      <div className="pt-4 border-t border-[#e5e5e5]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {category && (
            <div className="text-sm text-(--us-body)/80 rounded-full border border-[#e5e5e5] hover:border-us-primary transition-colors px-4 py-2">
              <span className="font-medium">Category: </span>
              <span className="text-us-primary font-semibold">
                <Link href={`/blog?category=${categorySlug}`}>{category}</Link>
              </span>
            </div>
          )}
          {/* Share Buttons */}
          <ShareButtons url={currentUrl} title={postTitle} />
        </div>
      </div>
    </div>
  );
}
