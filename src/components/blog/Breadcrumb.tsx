"use client";

import Link from "next/link";
import { Home, ChevronRight } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbProps {
  items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-2 text-sm text-(--us-body)/80"
    >
      <Link
        href="/"
        className="flex items-center gap-1 hover:text-us-primary transition-colors"
      >
        <Home className="w-4 h-4 mr-0.5" />
        <span>Home</span>
      </Link>

      {items.map((item, index) => (
        <span key={index} className="flex items-center gap-2">
          <ChevronRight className="w-4 h-4 text-(--us-body)/80" />
          {item.href ? (
            <Link
              href={item.href}
              className="hover:text-us-primary transition-colors capitalize"
            >
              {item.label}
            </Link>
          ) : (
            <span className="text-(--us-body)/80 font-medium line-clamp-1 max-w-[512px]">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
