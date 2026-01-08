"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Search, X, Loader2, Package, ArrowRight } from "lucide-react";

interface SearchResult {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  image_url?: string;
  category?: string;
  type: "product" | "bundle";
}

interface SearchBarProps {
  className?: string;
  onClose?: () => void;
  autoFocus?: boolean;
}

export function SearchBar({
  className = "",
  onClose,
  autoFocus,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced search
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&limit=8`
      );
      const data = await res.json();

      // Combine products and bundles
      const combined: SearchResult[] = [
        ...(data.products || []).slice(0, 5).map((p: SearchResult) => ({
          ...p,
          type: "product" as const,
        })),
        ...(data.bundles || []).slice(0, 3).map((b: SearchResult) => ({
          ...b,
          type: "bundle" as const,
        })),
      ];

      setResults(combined);
    } catch (error) {
      console.error("Search error:", error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Handle input change with debounce
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);
    setIsOpen(true);

    // Clear previous timeout
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    // Set new debounce
    debounceRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  // Handle clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Auto focus
  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  // Handle form submit (go to search page)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      setIsOpen(false);
      onClose?.();
    }
  };

  // Handle result click
  const handleResultClick = (result: SearchResult) => {
    const path =
      result.type === "bundle"
        ? `/bundles/${result.slug}`
        : `/product/${result.slug}`;
    router.push(path);
    setIsOpen(false);
    setQuery("");
    onClose?.();
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={handleInputChange}
            onFocus={() => query && setIsOpen(true)}
            placeholder="Search products..."
            className="w-full pl-10 pr-10 py-2.5 bg-gray-100 border-0 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-zh-primary focus:bg-white transition-all"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                inputRef.current?.focus();
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {/* Dropdown Results */}
      {isOpen && (query || results.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-50 max-h-[400px] overflow-y-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 text-zh-primary animate-spin" />
            </div>
          ) : results.length > 0 ? (
            <>
              <div className="divide-y divide-gray-100">
                {results.map((result) => (
                  <button
                    key={`${result.type}-${result.id}`}
                    onClick={() => handleResultClick(result)}
                    className="w-full flex items-center gap-3 p-3 hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      {result.image_url ? (
                        <Image
                          src={result.image_url}
                          alt={result.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Package className="w-5 h-5 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-zh-headline truncate text-sm">
                        {result.name}
                      </p>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-zh-primary">
                          ${result.price}
                        </span>
                        <span
                          className={`text-xs px-1.5 py-0.5 rounded ${
                            result.type === "bundle"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {result.type === "bundle"
                            ? "Bundle"
                            : result.category}
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* View All Results */}
              <button
                onClick={handleSubmit}
                className="w-full flex items-center justify-center gap-2 py-3 bg-gray-50 text-zh-primary font-medium hover:bg-gray-100 transition-colors text-sm"
              >
                View all results for &quot;{query}&quot;
                <ArrowRight className="w-4 h-4" />
              </button>
            </>
          ) : query ? (
            <div className="py-8 text-center text-gray-500">
              <Package className="w-10 h-10 mx-auto mb-2 text-gray-300" />
              <p className="text-sm">
                No results found for &quot;{query}&quot;
              </p>
              <Link
                href="/shop"
                className="text-zh-primary text-sm hover:underline mt-1 inline-block"
              >
                Browse all products
              </Link>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
