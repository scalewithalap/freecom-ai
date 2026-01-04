"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  Search,
  Loader2,
  Package,
  FileText,
  Layers,
  ChevronRight,
  ArrowLeft,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface Product {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  image_url?: string;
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

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [results, setResults] = useState<SearchResults>({
    products: [],
    bundles: [],
    blogPosts: [],
  });
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  // Perform search
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setResults({ products: [], bundles: [], blogPosts: [] });
      setHasSearched(false);
      return;
    }

    setLoading(true);
    setHasSearched(true);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(searchQuery)}&limit=50`
      );
      const data = await res.json();
      setResults({
        products: data.products || [],
        bundles: data.bundles || [],
        blogPosts: data.blogPosts || [],
      });
    } catch (error) {
      console.error("Search error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  // Search on mount if query exists
  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery);
    }
  }, [initialQuery, performSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(searchInput);
    performSearch(searchInput);
    // Update URL
    window.history.replaceState(
      null,
      "",
      `/search?q=${encodeURIComponent(searchInput)}`
    );
  };

  const totalResults =
    results.products.length + results.bundles.length + results.blogPosts.length;

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Back Link */}
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 text-gray-500 hover:text-[#CB0000] mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Shop
          </Link>

          {/* Search Header */}
          <motion.div
            className="mb-10"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.4 }}
          >
            <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-6">
              Search Results
            </h1>

            <form onSubmit={handleSearch} className="relative max-w-2xl">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search products, bundles, articles..."
                  className="pl-12 pr-24 py-6 text-lg rounded-2xl border-gray-200 bg-white/80 backdrop-blur-sm shadow-lg"
                />
                <Button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-6 rounded-xl bg-[#CB0000] hover:bg-purple-600 font-bold"
                >
                  Search
                </Button>
              </div>
            </form>

            {hasSearched && !loading && (
              <p className="mt-4 text-gray-600">
                {totalResults > 0 ? (
                  <>
                    Found <span className="font-bold">{totalResults}</span>{" "}
                    result{totalResults !== 1 ? "s" : ""} for &ldquo;
                    <span className="font-medium">{query}</span>&rdquo;
                  </>
                ) : (
                  <>
                    No results found for &ldquo;
                    <span className="font-medium">{query}</span>&rdquo;
                  </>
                )}
              </p>
            )}
          </motion.div>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-10 h-10 text-[#CB0000] animate-spin" />
            </div>
          )}

          {/* No Results */}
          {!loading && hasSearched && totalResults === 0 && (
            <motion.div
              className="glass-content-card p-12 text-center"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
            >
              <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mx-auto mb-6">
                <Package className="w-10 h-10 text-gray-300" />
              </div>
              <h2 className="font-heading text-xl font-bold text-[#070707] mb-2">
                No results found
              </h2>
              <p className="text-gray-500 mb-6">
                Try different keywords or browse our products
              </p>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-purple-600 text-white font-bold rounded-full px-8">
                  Browse All Products
                </Button>
              </Link>
            </motion.div>
          )}

          {/* Results */}
          {!loading && totalResults > 0 && (
            <div className="space-y-12">
              {/* Products Section */}
              {results.products.length > 0 && (
                <motion.section
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  transition={{ delay: 0.1 }}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-[#CB0000]/10 flex items-center justify-center">
                      <Package className="w-4 h-4 text-[#CB0000]" />
                    </div>
                    <h2 className="font-heading text-xl font-bold text-[#070707]">
                      Products ({results.products.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {results.products.map((product) => (
                      <Link
                        key={product.id}
                        href={`/product/${product.slug}`}
                        className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                      >
                        <div className="relative aspect-4/3 bg-gray-100">
                          {product.image_url ? (
                            <Image
                              src={product.image_url}
                              alt={product.name}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <Package className="w-12 h-12 text-gray-300" />
                            </div>
                          )}
                        </div>
                        <div className="p-5">
                          {product.category_label && (
                            <span className="text-xs text-purple-600 font-medium mb-1 block">
                              {product.category_label}
                            </span>
                          )}
                          <h3 className="font-heading font-bold text-[#070707] group-hover:text-[#CB0000] transition-colors mb-2">
                            {product.name}
                          </h3>
                          {product.short_description && (
                            <p className="text-sm text-gray-500 line-clamp-2 mb-3">
                              {product.short_description}
                            </p>
                          )}
                          <span className="font-heading font-bold text-lg text-[#CB0000]">
                            ${product.price}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.section>
              )}

              {/* Bundles Section */}
              {results.bundles.length > 0 && (
                <motion.section
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  transition={{ delay: 0.2 }}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center">
                      <Layers className="w-4 h-4 text-purple-600" />
                    </div>
                    <h2 className="font-heading text-xl font-bold text-[#070707]">
                      Bundles ({results.bundles.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {results.bundles.map((bundle) => (
                      <Link
                        key={bundle.id}
                        href={`/bundles/${bundle.slug}`}
                        className="group bg-linear-to-br from-purple-50 to-pink-50 rounded-2xl overflow-hidden border border-purple-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 flex"
                      >
                        <div className="relative w-40 shrink-0 bg-purple-100">
                          {bundle.image_url ? (
                            <Image
                              src={bundle.image_url}
                              alt={bundle.name}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <Layers className="w-10 h-10 text-purple-300" />
                            </div>
                          )}
                        </div>
                        <div className="p-5 flex-1">
                          <span className="inline-block text-xs px-2 py-1 bg-purple-200 text-purple-700 rounded-full font-medium mb-2">
                            Bundle
                          </span>
                          <h3 className="font-heading font-bold text-[#070707] group-hover:text-purple-600 transition-colors mb-2">
                            {bundle.name}
                          </h3>
                          {bundle.short_description && (
                            <p className="text-sm text-gray-500 line-clamp-2 mb-3">
                              {bundle.short_description}
                            </p>
                          )}
                          <span className="font-heading font-bold text-lg text-purple-600">
                            ${bundle.price}
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.section>
              )}

              {/* Blog Posts Section */}
              {results.blogPosts.length > 0 && (
                <motion.section
                  initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                  transition={{ delay: 0.3 }}
                >
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                      <FileText className="w-4 h-4 text-blue-600" />
                    </div>
                    <h2 className="font-heading text-xl font-bold text-[#070707]">
                      Blog Articles ({results.blogPosts.length})
                    </h2>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {results.blogPosts.map((post) => (
                      <Link
                        key={post.id}
                        href={`/blog/${post.slug}`}
                        className="group bg-linear-to-br from-blue-50 to-cyan-50 rounded-2xl overflow-hidden border border-blue-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                      >
                        <div className="relative aspect-video bg-blue-100">
                          {post.featured_image ? (
                            <Image
                              src={post.featured_image}
                              alt={post.title}
                              fill
                              className="object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="flex items-center justify-center h-full">
                              <FileText className="w-10 h-10 text-blue-300" />
                            </div>
                          )}
                        </div>
                        <div className="p-5">
                          {post.category && (
                            <span className="text-xs text-blue-600 font-medium mb-1 block">
                              {post.category}
                            </span>
                          )}
                          <h3 className="font-heading font-bold text-[#070707] group-hover:text-blue-600 transition-colors mb-2">
                            {post.title}
                          </h3>
                          {post.excerpt && (
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {post.excerpt}
                            </p>
                          )}
                          <div className="flex items-center gap-1 mt-3 text-blue-600 text-sm font-medium">
                            Read article
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </motion.section>
              )}
            </div>
          )}

          {/* Empty State - Before Search */}
          {!hasSearched && !loading && (
            <motion.div
              className="glass-content-card p-12 text-center"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
            >
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
                <Search className="w-10 h-10 text-[#CB0000]" />
              </div>
              <h2 className="font-heading text-xl font-bold text-[#070707] mb-2">
                Start Searching
              </h2>
              <p className="text-gray-500">
                Enter a keyword to search products, bundles, and blog articles
              </p>
            </motion.div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-10 h-10 text-[#CB0000] animate-spin" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
