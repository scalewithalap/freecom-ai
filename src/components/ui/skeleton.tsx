"use client";

/**
 * Skeleton Loader Components
 *
 * Reusable skeleton components for loading states.
 * Usage: <ProductSkeleton /> or <Skeleton className="h-4 w-full" />
 */

import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

// Base skeleton component
export function Skeleton({ className }: SkeletonProps) {
  return <div className={cn("skeleton", className)} />;
}

// Text skeleton
export function SkeletonText({ className }: SkeletonProps) {
  return <div className={cn("skeleton skeleton-text", className)} />;
}

// Avatar skeleton
export function SkeletonAvatar({ className }: SkeletonProps) {
  return <div className={cn("skeleton skeleton-avatar", className)} />;
}

// Image skeleton
export function SkeletonImage({ className }: SkeletonProps) {
  return <div className={cn("skeleton skeleton-image", className)} />;
}

// Button skeleton
export function SkeletonButton({ className }: SkeletonProps) {
  return <div className={cn("skeleton skeleton-button", className)} />;
}

// Product card skeleton - matches ProductCard layout
export function ProductSkeleton() {
  return (
    <div className="skeleton-product-card rounded-2xl overflow-hidden border border-gray-100 p-4">
      {/* Image */}
      <div className="skeleton skeleton-product-image w-full" />

      {/* Content */}
      <div className="mt-4 space-y-3">
        {/* Category badge */}
        <div className="skeleton h-5 w-16 rounded-full" />

        {/* Title */}
        <div className="skeleton skeleton-product-title" />

        {/* Description */}
        <div className="space-y-1.5">
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-4/5" />
        </div>

        {/* Price */}
        <div className="flex items-center gap-2">
          <div className="skeleton skeleton-product-price" />
          <div className="skeleton h-5 w-12" />
        </div>

        {/* Button */}
        <div className="skeleton h-10 w-full rounded-lg" />
      </div>
    </div>
  );
}

// Product grid skeleton - for shop pages
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <ProductSkeleton key={i} />
      ))}
    </div>
  );
}

// Blog card skeleton
export function BlogSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden border border-gray-100">
      {/* Image */}
      <div className="skeleton aspect-16/10 w-full" />

      {/* Content */}
      <div className="p-5 space-y-3">
        {/* Category & Date */}
        <div className="flex items-center gap-2">
          <div className="skeleton h-5 w-20 rounded-full" />
          <div className="skeleton h-4 w-24" />
        </div>

        {/* Title */}
        <div className="skeleton h-6 w-full" />

        {/* Excerpt */}
        <div className="space-y-1.5">
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-3/4" />
        </div>

        {/* Author */}
        <div className="flex items-center gap-3 pt-2">
          <div className="skeleton skeleton-avatar" />
          <div className="skeleton h-4 w-24" />
        </div>
      </div>
    </div>
  );
}

// Blog grid skeleton
export function BlogGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <BlogSkeleton key={i} />
      ))}
    </div>
  );
}

// Cart item skeleton
export function CartItemSkeleton() {
  return (
    <div className="flex items-center gap-4 p-4 border border-gray-100 rounded-xl">
      <div className="skeleton w-20 h-20 rounded-lg" />
      <div className="flex-1 space-y-2">
        <div className="skeleton h-5 w-3/4" />
        <div className="skeleton h-4 w-1/2" />
      </div>
      <div className="skeleton h-8 w-20" />
    </div>
  );
}

// Table row skeleton
export function TableRowSkeleton({ columns = 5 }: { columns?: number }) {
  return (
    <div className="flex items-center gap-4 p-4 border-b border-gray-100">
      {Array.from({ length: columns }).map((_, i) => (
        <div key={i} className="skeleton h-4 flex-1" />
      ))}
    </div>
  );
}

// Stats card skeleton
export function StatsSkeleton() {
  return (
    <div className="p-6 rounded-xl border border-gray-100 space-y-3">
      <div className="skeleton h-4 w-24" />
      <div className="skeleton h-8 w-16" />
      <div className="skeleton h-3 w-20" />
    </div>
  );
}
