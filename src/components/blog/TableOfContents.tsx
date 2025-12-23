"use client";

import { useEffect, useState } from "react";
import { List } from "lucide-react";

interface TOCItem {
  id: string;
  text: string;
  level: number;
}

interface TableOfContentsProps {
  content: string;
  className?: string;
}

export function TableOfContents({
  content,
  className = "",
}: TableOfContentsProps) {
  const [items, setItems] = useState<TOCItem[]>([]);
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    // Parse headings from HTML content
    const parser = new DOMParser();
    const doc = parser.parseFromString(content, "text/html");
    const headings = doc.querySelectorAll("h1, h2, h3");

    const tocItems: TOCItem[] = [];
    headings.forEach((heading, index) => {
      const id = `heading-${index}`;
      const text = heading.textContent || "";
      const level = parseInt(heading.tagName[1]);

      if (text.trim()) {
        tocItems.push({ id, text, level });
      }
    });

    setItems(tocItems);
  }, [content]);

  useEffect(() => {
    // Add IDs to actual heading elements in the DOM
    const headings = document.querySelectorAll(
      ".prose h1, .prose h2, .prose h3"
    );
    headings.forEach((heading, index) => {
      heading.id = `heading-${index}`;
    });

    // Intersection observer for active heading
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      { rootMargin: "-100px 0px -80% 0px" }
    );

    headings.forEach((heading) => observer.observe(heading));

    return () => observer.disconnect();
  }, [items]);

  const scrollToHeading = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 100; // Account for sticky header
      const top = element.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top, behavior: "smooth" });
    }
  };

  if (items.length < 3) {
    return null; // Don't show TOC for short posts
  }

  return (
    <nav className={`bg-gray-50 rounded-xl p-5 ${className}`}>
      <h3 className="font-heading font-bold text-sm text-[#070707] mb-4 flex items-center gap-2">
        <List className="w-4 h-4" />
        Table of Contents
      </h3>
      <ul className="space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            style={{ paddingLeft: `${(item.level - 1) * 12}px` }}
          >
            <button
              onClick={() => scrollToHeading(item.id)}
              className={`text-sm text-left w-full hover:text-[#CB0000] transition-colors line-clamp-2 ${
                activeId === item.id
                  ? "text-[#CB0000] font-semibold"
                  : "text-gray-600"
              }`}
            >
              {item.text}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
