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
        className="prose prose-lg max-w-full w-full
          [word-break:normal] wrap-anywhere
          prose-headings:font-heading prose-headings:text-[#070707] prose-headings:font-bold
          prose-h2:text-2xl prose-h2:mt-10 prose-h2:mb-4
          prose-h3:text-xl prose-h3:mt-8 prose-h3:mb-3
          prose-p:text-[#1a1a1a]/80 prose-p:leading-relaxed prose-p:mb-4
          prose-a:text-[#CB0000] prose-a:no-underline hover:prose-a:underline
          prose-strong:text-[#070707] prose-strong:font-semibold
          prose-blockquote:border-l-4 prose-blockquote:border-[#CB0000] prose-blockquote:bg-[#fafafa] prose-blockquote:py-4 prose-blockquote:px-6 prose-blockquote:rounded-r-lg prose-blockquote:italic prose-blockquote:text-[#1a1a1a]/80 prose-blockquote:not-italic prose-blockquote:font-normal
          prose-ul:list-disc prose-ul:pl-6 prose-ul:my-4
          prose-ol:list-decimal prose-ol:pl-6 prose-ol:my-4
          prose-li:text-[#1a1a1a]/80 prose-li:mb-2
          prose-code:bg-[#1a1a1a]/5 prose-code:px-2 prose-code:py-0.5 prose-code:rounded prose-code:text-[#CB0000] prose-code:text-sm
          prose-pre:bg-[#1a1a1a] prose-pre:text-white prose-pre:rounded-xl prose-pre:p-6 prose-pre:overflow-x-auto prose-pre:max-w-full
          prose-img:rounded-xl prose-img:my-8 prose-img:mx-auto prose-img:max-w-full
          prose-hr:border-[#e5e5e5] prose-hr:my-8
          prose-figcaption:text-center prose-figcaption:text-sm prose-figcaption:text-[#1a1a1a]/50 prose-figcaption:mt-2"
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
