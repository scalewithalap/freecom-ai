"use client";

import { useState, useEffect } from "react";
import { Copy, Check, Facebook, Linkedin } from "lucide-react";

// ============================================
// SHARE BUTTONS COMPONENT
// ============================================

interface ShareButtonsProps {
  url: string;
  title: string;
  variant?: "inline" | "vertical";
}

export function ShareButtons({
  url,
  title,
  variant = "inline",
}: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const shareUrls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
    twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
  };

  const buttonClass =
    "w-9 h-9 flex items-center justify-center rounded-full border border-[#e5e5e5] text-[#1a1a1a]/60 hover:border-[#CB0000] hover:text-[#CB0000] transition-colors";

  const containerClass =
    variant === "vertical" ? "flex flex-col gap-2" : "flex items-center gap-2";

  return (
    <div className={containerClass}>
      {/* Copy Link Button */}
      <button
        onClick={handleCopyLink}
        className={`${variant === "inline" ? "px-4 py-2 rounded-full border border-[#e5e5e5] text-sm flex items-center gap-2 text-[#1a1a1a]/70 hover:border-[#CB0000] hover:text-[#CB0000] transition-colors" : buttonClass}`}
      >
        {copied ? (
          <>
            <Check className="w-4 h-4 text-green-600" />
            {variant === "inline" && (
              <span className="text-green-600">Copied!</span>
            )}
          </>
        ) : (
          <>
            <Copy className="w-4 h-4" />
            {variant === "inline" && <span>Copy link</span>}
          </>
        )}
      </button>

      {/* Facebook */}
      <a
        href={shareUrls.facebook}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
        title="Share on Facebook"
      >
        <Facebook className="w-4 h-4" />
      </a>

      {/* X (Twitter) - Using custom SVG for X logo */}
      <a
        href={shareUrls.twitter}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
        title="Share on X"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      </a>

      {/* LinkedIn */}
      <a
        href={shareUrls.linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass}
        title="Share on LinkedIn"
      >
        <Linkedin className="w-4 h-4" />
      </a>
    </div>
  );
}

// ============================================
// TABLE OF CONTENTS COMPONENT
// ============================================

interface TOCItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  items: TOCItem[];
}

export function TableOfContents({ items }: TableOfContentsProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (items.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-100px 0px -70% 0px" }
    );

    items.forEach((item) => {
      const element = document.getElementById(item.id);
      if (element) observer.observe(element);
    });

    return () => observer.disconnect();
  }, [items]);

  if (items.length === 0) return null;

  return (
    <div className="glass-content-card p-6">
      <h3 className="font-heading font-bold text-sm text-[#070707] uppercase tracking-wider mb-4">
        Table of contents
      </h3>
      <nav className="space-y-1">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`block py-1.5 text-sm border-l-2 pl-3 transition-colors ${
              activeId === item.id
                ? "border-[#CB0000] text-[#070707] font-medium"
                : "border-transparent text-[#1a1a1a]/60 hover:text-[#1a1a1a] hover:border-[#1a1a1a]/20"
            } ${item.level === 3 ? "ml-3 text-xs" : ""}`}
          >
            {item.text}
          </a>
        ))}
      </nav>
    </div>
  );
}

// ============================================
// EXTRACT TOC FROM HTML CONTENT
// ============================================

export function extractTableOfContents(html: string): TOCItem[] {
  if (typeof window === "undefined" || !html) return [];

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const headings = doc.querySelectorAll("h2, h3");
  const toc: TOCItem[] = [];

  headings.forEach((heading, index) => {
    const id =
      heading.id ||
      `heading-${
        heading.textContent
          ?.toLowerCase()
          .replace(/\s+/g, "-")
          .replace(/[^a-z0-9-]/g, "") || index
      }`;
    const text = heading.textContent || "";
    const level = heading.tagName === "H2" ? 2 : 3;
    if (text.trim()) {
      toc.push({ id, text, level });
    }
  });

  return toc;
}

// ============================================
// ADD IDS TO HEADINGS IN CONTENT
// ============================================

export function addHeadingIds(html: string): string {
  if (typeof window === "undefined" || !html) return html;

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const headings = doc.querySelectorAll("h2, h3");

  headings.forEach((heading, index) => {
    if (!heading.id) {
      heading.id = `heading-${
        heading.textContent
          ?.toLowerCase()
          .replace(/\s+/g, "-")
          .replace(/[^a-z0-9-]/g, "") || index
      }`;
    }
  });

  return doc.body.innerHTML;
}
