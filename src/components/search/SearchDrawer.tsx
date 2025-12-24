"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Search,
  X,
  Loader2,
  Package,
  ArrowRight,
  Sparkles,
  TrendingUp,
  Clock,
  ChevronRight,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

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

interface SearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchDrawer({ isOpen, onClose }: SearchDrawerProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches] = useState<string[]>([
    "Notion",
    "AI Templates",
    "Marketing",
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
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
        `/api/search?q=${encodeURIComponent(searchQuery)}&limit=10`
      );
      const data = await res.json();

      const combined: SearchResult[] = [
        ...(data.products || []).slice(0, 7).map((p: SearchResult) => ({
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setQuery(value);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      performSearch(value);
    }, 300);
  };

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setQuery("");
      setResults([]);
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query)}`);
      onClose();
    }
  };

  const handleResultClick = (result: SearchResult) => {
    const path =
      result.type === "bundle"
        ? `/bundles/${result.slug}`
        : `/product/${result.slug}`;
    router.push(path);
    onClose();
  };

  const popularSearches = ["Notion", "Templates", "AI", "Startup", "Marketing"];

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] p-0 border-l border-white/10 bg-linear-to-b from-white via-white to-gray-50/80 backdrop-blur-xl flex flex-col overflow-hidden"
      >
        {/* Decorative gradient orbs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-[#CB0000]/5 to-[#6900FF]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-linear-to-tr from-[#6900FF]/5 to-[#CB0000]/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

        {/* Header */}
        <SheetHeader className="relative px-6 pt-6 pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-heading text-2xl font-bold text-[#070707] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-[#CB0000] to-[#FF6B6B] flex items-center justify-center shadow-lg shadow-[#CB0000]/20">
                <Search className="w-5 h-5 text-white" />
              </div>
              Search
            </SheetTitle>
          </div>
        </SheetHeader>

        {/* Search Input */}
        <div className="relative px-6 py-4">
          <form onSubmit={handleSubmit} className="relative group">
            <div className="absolute inset-0 bg-linear-to-r from-[#CB0000]/20 to-[#6900FF]/20 rounded-2xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative bg-white rounded-2xl shadow-lg shadow-black/5 border border-gray-100 overflow-hidden transition-all duration-300 group-focus-within:shadow-xl group-focus-within:shadow-[#CB0000]/10 group-focus-within:border-[#CB0000]/20">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#CB0000] transition-colors duration-300" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleInputChange}
                placeholder="What are you looking for?"
                className="w-full pl-14 pr-14 py-5 bg-transparent text-base font-medium text-[#070707] placeholder:text-gray-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setResults([]);
                    inputRef.current?.focus();
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center transition-all duration-200 hover:scale-110"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Results Area */}
        <div className="flex-1 overflow-y-auto px-6 pb-6">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16">
              <div className="relative">
                <div
                  className="w-16 h-16 rounded-full bg-linear-to-r from-[#CB0000] to-[#6900FF] animate-spin"
                  style={{ animationDuration: "1.5s" }}
                >
                  <div className="absolute inset-1 bg-white rounded-full" />
                </div>
                <Loader2 className="absolute inset-0 m-auto w-6 h-6 text-[#CB0000]" />
              </div>
              <p className="mt-4 text-gray-500 font-medium">Searching...</p>
            </div>
          ) : results.length > 0 ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">
                {results.length} Results for &ldquo;{query}&rdquo;
              </p>
              {results.map((result, index) => (
                <button
                  key={`${result.type}-${result.id}`}
                  onClick={() => handleResultClick(result)}
                  className="w-full group relative bg-white rounded-2xl p-4 border border-gray-100 hover:border-[#CB0000]/20 shadow-sm hover:shadow-xl hover:shadow-[#CB0000]/5 transition-all duration-300 text-left hover:-translate-y-0.5"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-linear-to-br from-gray-100 to-gray-50 shrink-0 shadow-inner">
                      {result.image_url ? (
                        <Image
                          src={result.image_url}
                          alt={result.name}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Package className="w-6 h-6 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-[#070707] truncate group-hover:text-[#CB0000] transition-colors duration-200">
                        {result.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-lg font-bold text-[#CB0000]">
                          ${result.price}
                        </span>
                        <span
                          className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                            result.type === "bundle"
                              ? "bg-linear-to-r from-purple-100 to-pink-100 text-purple-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          {result.type === "bundle"
                            ? "Bundle"
                            : result.category}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-300 group-hover:text-[#CB0000] group-hover:translate-x-1 transition-all duration-200" />
                  </div>
                </button>
              ))}

              <Button
                onClick={handleSubmit}
                className="w-full mt-6 bg-linear-to-r from-[#CB0000] to-[#FF6B6B] hover:from-[#6900FF] hover:to-[#9B4DFF] text-white font-semibold py-6 rounded-2xl shadow-lg shadow-[#CB0000]/20 hover:shadow-[#6900FF]/20 transition-all duration-300 hover:-translate-y-0.5"
              >
                View all results
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          ) : query ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-gray-100 to-gray-50 flex items-center justify-center mb-6 shadow-inner">
                <Package className="w-10 h-10 text-gray-300" />
              </div>
              <h3 className="font-heading font-bold text-xl text-[#070707] mb-2">
                No results found
              </h3>
              <p className="text-gray-500 mb-6 max-w-[250px]">
                We couldn&apos;t find anything for &ldquo;{query}&rdquo;. Try
                different keywords.
              </p>
              <Link href="/shop" onClick={onClose}>
                <Button
                  variant="outline"
                  className="rounded-full border-2 hover:border-[#CB0000] hover:text-[#CB0000]"
                >
                  Browse all products
                </Button>
              </Link>
            </div>
          ) : (
            /* Empty State - Suggestions */
            <div className="space-y-8">
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                      Recent
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        onClick={() => {
                          setQuery(term);
                          performSearch(term);
                        }}
                        className="px-4 py-2.5 bg-white border border-gray-200 hover:border-[#CB0000]/30 rounded-xl text-sm font-medium text-gray-700 hover:text-[#CB0000] shadow-sm hover:shadow-md transition-all duration-200"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Popular Searches */}
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-4 h-4 text-[#CB0000]" />
                  <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Trending
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {popularSearches.map((term) => (
                    <button
                      key={term}
                      onClick={() => {
                        setQuery(term);
                        performSearch(term);
                      }}
                      className="group px-4 py-2.5 bg-linear-to-r from-gray-50 to-white border border-gray-100 hover:from-[#CB0000]/5 hover:to-[#6900FF]/5 hover:border-[#CB0000]/20 rounded-xl text-sm font-medium text-gray-600 hover:text-[#CB0000] shadow-sm hover:shadow-md transition-all duration-200"
                    >
                      <span className="flex items-center gap-2">
                        <Sparkles className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        {term}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Links */}
              <div className="p-5 bg-linear-to-br from-[#070707] to-[#1A1A1A] rounded-2xl">
                <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#F5A623]" />
                  Quick Access
                </h4>
                <div className="space-y-2">
                  {[
                    { label: "View all products", href: "/shop" },
                    { label: "Browse bundles", href: "/bundles" },
                    { label: "See what's new", href: "/shop?sort=newest" },
                  ].map((link) => (
                    <Link
                      key={link.label}
                      href={link.href}
                      onClick={onClose}
                      className="flex items-center justify-between py-2.5 px-3 rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-all duration-200 group"
                    >
                      <span className="text-sm font-medium">{link.label}</span>
                      <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="relative px-6 py-4 bg-linear-to-t from-gray-50 to-transparent">
          <button
            onClick={onClose}
            className="w-full py-3 text-center text-sm font-medium text-gray-500 hover:text-[#CB0000] transition-colors duration-200"
          >
            Press ESC or click here to close
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
