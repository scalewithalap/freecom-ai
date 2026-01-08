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
  Sparkles,
  TrendingUp,
  Clock,
  ChevronRight,
  FileText,
  Layers,
  ArrowRight,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

interface Product {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  image_url?: string;
  category?: string;
  category_label?: string;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  image_url?: string;
}

interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt?: string;
  featured_image?: string;
  category?: string;
}

interface SearchResults {
  products: Product[];
  bundles: Bundle[];
  blogPosts: BlogPost[];
}

interface SearchDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchDrawer({ isOpen, onClose }: SearchDrawerProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>({
    products: [],
    bundles: [],
    blogPosts: [],
  });
  const [isLoading, setIsLoading] = useState(false);
  const [recentSearches] = useState<string[]>([
    "Notion",
    "AI Templates",
    "Marketing",
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Debounced search (300ms)
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults({ products: [], bundles: [], blogPosts: [] });
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&limit=10`
      );
      const data = await res.json();

      setResults({
        products: data.products || [],
        bundles: data.bundles || [],
        blogPosts: data.blogPosts || [],
      });
    } catch (error) {
      console.error("Search error:", error);
      setResults({ products: [], bundles: [], blogPosts: [] });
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
      setResults({ products: [], bundles: [], blogPosts: [] });
    }
  }, [isOpen]);

  const handleResultClick = (path: string) => {
    router.push(path);
    onClose();
  };

  const totalResults =
    results.products.length + results.bundles.length + results.blogPosts.length;
  const popularSearches = ["Notion", "Templates", "AI", "Startup", "Marketing"];

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] p-0 border-l border-white/10 bg-linear-to-b from-white via-white to-gray-50/80 backdrop-blur-xl flex flex-col overflow-hidden"
      >
        {/* Decorative gradient orbs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-zh-primary/5 to-purple-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-linear-to-tr from-purple-600/5 to-(--zh-primary)/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

        {/* Header */}
        <SheetHeader className="relative px-6 pt-6 pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-heading text-2xl font-bold text-zh-headline flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-zh-primary to-[#FF6B6B] flex items-center justify-center shadow-lg shadow-(--zh-primary)/20">
                <Search className="w-5 h-5 text-white" />
              </div>
              Search
            </SheetTitle>
          </div>
        </SheetHeader>

        {/* Search Input */}
        <div className="relative px-6 py-4">
          <form onSubmit={(e) => e.preventDefault()} className="relative group">
            <div className="absolute inset-0 bg-linear-to-r from-zh-primary/20 to-purple-600/20 rounded-2xl blur-xl opacity-0 group-focus-within:opacity-100 transition-opacity duration-500" />
            <div className="relative bg-white rounded-2xl shadow-lg shadow-black/5 border border-gray-100 overflow-hidden transition-all duration-300 group-focus-within:shadow-xl group-focus-within:shadow-(--zh-primary)/10 group-focus-within:border-zh-primary/20">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-zh-primary transition-colors duration-300" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={handleInputChange}
                placeholder="Search products, bundles, articles..."
                className="w-full pl-14 pr-14 py-5 bg-transparent text-base font-medium text-zh-headline placeholder:text-gray-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setResults({ products: [], bundles: [], blogPosts: [] });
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
                  className="w-16 h-16 rounded-full bg-linear-to-r from-zh-primary to-purple-600 animate-spin"
                  style={{ animationDuration: "1.5s" }}
                >
                  <div className="absolute inset-1 bg-white rounded-full" />
                </div>
                <Loader2 className="absolute inset-0 m-auto w-6 h-6 text-zh-primary" />
              </div>
              <p className="mt-4 text-gray-500 font-medium">Searching...</p>
            </div>
          ) : totalResults > 0 ? (
            <div className="space-y-6">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                {totalResults} Results for &ldquo;{query}&rdquo;
              </p>

              {/* Products Section */}
              {results.products.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Package className="w-4 h-4 text-zh-primary" />
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Products ({results.products.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {results.products.slice(0, 5).map((product) => (
                      <button
                        key={product.id}
                        onClick={() =>
                          handleResultClick(`/product/${product.slug}`)
                        }
                        className="w-full group relative bg-white rounded-xl p-3 border border-gray-100 hover:border-zh-primary/20 shadow-sm hover:shadow-lg transition-all duration-200 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                            {product.image_url ? (
                              <Image
                                src={product.image_url}
                                alt={product.name}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex items-center justify-center h-full">
                                <Package className="w-5 h-5 text-gray-300" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-zh-headline truncate group-hover:text-zh-primary transition-colors">
                              {product.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-sm font-bold text-zh-primary">
                                ${product.price}
                              </span>
                              {product.category_label && (
                                <span className="text-xs text-gray-400">
                                  {product.category_label}
                                </span>
                              )}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-zh-primary transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Bundles Section */}
              {results.bundles.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Layers className="w-4 h-4 text-purple-500" />
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Bundles ({results.bundles.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {results.bundles.slice(0, 3).map((bundle) => (
                      <button
                        key={bundle.id}
                        onClick={() =>
                          handleResultClick(`/bundles/${bundle.slug}`)
                        }
                        className="w-full group relative bg-linear-to-r from-purple-50 to-pink-50 rounded-xl p-3 border border-purple-100 hover:border-purple-200 shadow-sm hover:shadow-lg transition-all duration-200 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-purple-100 shrink-0">
                            {bundle.image_url ? (
                              <Image
                                src={bundle.image_url}
                                alt={bundle.name}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex items-center justify-center h-full">
                                <Layers className="w-5 h-5 text-purple-300" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-zh-headline truncate group-hover:text-purple-600 transition-colors">
                              {bundle.name}
                            </p>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-sm font-bold text-purple-600">
                                ${bundle.price}
                              </span>
                              <span className="text-xs px-2 py-0.5 bg-purple-200 text-purple-700 rounded-full font-medium">
                                Bundle
                              </span>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-purple-300 group-hover:text-purple-600 transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Blog Posts Section */}
              {results.blogPosts.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <FileText className="w-4 h-4 text-blue-500" />
                    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Articles ({results.blogPosts.length})
                    </span>
                  </div>
                  <div className="space-y-2">
                    {results.blogPosts.slice(0, 3).map((post) => (
                      <button
                        key={post.id}
                        onClick={() => handleResultClick(`/blog/${post.slug}`)}
                        className="w-full group relative bg-linear-to-r from-blue-50 to-cyan-50 rounded-xl p-3 border border-blue-100 hover:border-blue-200 shadow-sm hover:shadow-lg transition-all duration-200 text-left"
                      >
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-blue-100 shrink-0">
                            {post.featured_image ? (
                              <Image
                                src={post.featured_image}
                                alt={post.title}
                                fill
                                className="object-cover"
                              />
                            ) : (
                              <div className="flex items-center justify-center h-full">
                                <FileText className="w-5 h-5 text-blue-300" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-zh-headline truncate group-hover:text-blue-600 transition-colors">
                              {post.title}
                            </p>
                            {post.category && (
                              <span className="text-xs text-blue-500 mt-0.5">
                                {post.category}
                              </span>
                            )}
                          </div>
                          <ChevronRight className="w-4 h-4 text-blue-300 group-hover:text-blue-600 transition-colors" />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* View All Results Button */}
              <Button
                onClick={() => {
                  router.push(`/search?q=${encodeURIComponent(query)}`);
                  onClose();
                }}
                className="w-full mt-6 bg-linear-to-r from-zh-primary to-[#FF6B6B] hover:from-purple-600 hover:to-[#9B4DFF] text-white font-semibold py-6 rounded-2xl shadow-lg shadow-(--zh-primary)/20 hover:shadow-purple-600/20 transition-all duration-300 hover:-translate-y-0.5"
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
              <h3 className="font-heading font-bold text-xl text-zh-headline mb-2">
                No results found
              </h3>
              <p className="text-gray-500 mb-6 max-w-[250px]">
                We couldn&apos;t find anything for &ldquo;{query}&rdquo;. Try
                different keywords.
              </p>
              <Link href="/shop" onClick={onClose}>
                <Button
                  variant="outline"
                  className="rounded-full border-2 hover:border-zh-primary hover:text-zh-primary"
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
                        className="px-4 py-2.5 bg-white border border-gray-200 hover:border-zh-primary/30 rounded-xl text-sm font-medium text-gray-700 hover:text-zh-primary shadow-sm hover:shadow-md transition-all duration-200"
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
                  <TrendingUp className="w-4 h-4 text-zh-primary" />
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
                      className="group px-4 py-2.5 bg-linear-to-r from-gray-50 to-white border border-gray-100 hover:from-zh-primary/5 hover:to-purple-600/5 hover:border-zh-primary/20 rounded-xl text-sm font-medium text-gray-600 hover:text-zh-primary shadow-sm hover:shadow-md transition-all duration-200"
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
              <div className="p-5 bg-linear-to-br from-zh-headline to-(--zh-body) rounded-2xl">
                <h4 className="font-semibold text-white mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#F5A623]" />
                  Quick Access
                </h4>
                <div className="space-y-2">
                  {[
                    { label: "View all products", href: "/shop" },
                    { label: "Browse bundles", href: "/bundles" },
                    { label: "Read our blog", href: "/blog" },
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
            className="w-full py-3 text-center text-sm font-medium text-gray-500 hover:text-zh-primary transition-colors duration-200"
          >
            Press ESC or click here to close
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
