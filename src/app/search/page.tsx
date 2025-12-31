"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  Search,
  Loader2,
  Package,
  X,
  SlidersHorizontal,
  Clock,
  TrendingUp,
  Grid3X3,
  List,
  ChevronDown,
  ArrowUpDown,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SearchFacets } from "@/components/search/SearchFacets";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface Product {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  original_price?: number;
  image_url?: string;
  category?: string;
  category_label?: string;
  format_label?: string;
  featured?: boolean;
  bestseller?: boolean;
  relevance_score?: number;
  match_type?: string;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  image_url?: string;
  featured?: boolean;
}

interface FacetItem {
  value: string;
  label: string;
  count: number;
}

interface Facets {
  categories: FacetItem[];
  formats: FacetItem[];
  price: { min: number; max: number; median: number };
}

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const format = searchParams.get("format") || "";
  const urlMinPrice = searchParams.get("minPrice");
  const urlMaxPrice = searchParams.get("maxPrice");

  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(query);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(category);
  const [selectedFormat, setSelectedFormat] = useState(format);
  const [minPrice, setMinPrice] = useState<number | null>(
    urlMinPrice ? parseFloat(urlMinPrice) : null
  );
  const [maxPrice, setMaxPrice] = useState<number | null>(
    urlMaxPrice ? parseFloat(urlMaxPrice) : null
  );
  const [facets, setFacets] = useState<Facets | null>(null);
  const [hasFuzzyMatch, setHasFuzzyMatch] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [popularSearches, setPopularSearches] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Advanced facets state
  const [selectedRating, setSelectedRating] = useState<number | null>(null);
  const [selectedReleasePeriod, setSelectedReleasePeriod] = useState(
    searchParams.get("release") || ""
  );

  // Pagination and display state
  const [displayCount, setDisplayCount] = useState(12);
  const [perPage, setPerPage] = useState(12);
  const [sortBy, setSortBy] = useState<string>("featured");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Fetch suggestions on mount
  useEffect(() => {
    async function fetchSuggestions() {
      try {
        const res = await fetch("/api/search/suggestions");
        if (res.ok) {
          const data = await res.json();
          setRecentSearches(data.recentSearches || []);
          setPopularSearches(data.popularSearches || []);
        }
      } catch (error) {
        console.error("Error fetching suggestions:", error);
      }
    }
    fetchSuggestions();
  }, []);

  // Main search effect
  useEffect(() => {
    async function performSearch() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query) params.set("q", query);
        if (selectedCategory) params.set("category", selectedCategory);
        if (selectedFormat) params.set("format", selectedFormat);
        if (minPrice) params.set("minPrice", minPrice.toString());
        if (maxPrice) params.set("maxPrice", maxPrice.toString());
        if (maxPrice) params.set("maxPrice", maxPrice.toString());
        if (selectedRating) params.set("minRating", selectedRating.toString());
        if (selectedReleasePeriod) params.set("release", selectedReleasePeriod);
        params.set("limit", "50");
        params.set("facets", "true");

        const res = await fetch(`/api/search?${params.toString()}`);
        const data = await res.json();

        setProducts(data.products || []);
        setBundles(data.bundles || []);
        setFacets(data.facets || null);
        setHasFuzzyMatch(data.hasFuzzyMatch || false);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setLoading(false);
      }
    }

    performSearch();
  }, [
    query,
    selectedCategory,
    selectedFormat,
    minPrice,
    maxPrice,
    selectedRating,
    selectedReleasePeriod,
  ]);

  // Update URL when filters change
  const updateURL = useCallback(
    (
      newCategory: string,
      newFormat: string,
      newMinPrice: number | null,
      newMaxPrice: number | null
    ) => {
      const params = new URLSearchParams();
      if (searchInput) params.set("q", searchInput);
      if (newCategory) params.set("category", newCategory);
      if (newFormat) params.set("format", newFormat);
      if (newMinPrice) params.set("minPrice", newMinPrice.toString());
      if (newMaxPrice) params.set("maxPrice", newMaxPrice.toString());
      router.push(`/search?${params.toString()}`);
    },
    [router, searchInput]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    const params = new URLSearchParams();
    if (searchInput) params.set("q", searchInput);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedFormat) params.set("format", selectedFormat);
    if (minPrice) params.set("minPrice", minPrice.toString());
    if (maxPrice) params.set("maxPrice", maxPrice.toString());
    router.push(`/search?${params.toString()}`);
  };

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    updateURL(cat, selectedFormat, minPrice, maxPrice);
  };

  const handleFormatChange = (fmt: string) => {
    setSelectedFormat(fmt);
    updateURL(selectedCategory, fmt, minPrice, maxPrice);
  };

  const handlePriceChange = (min: number | null, max: number | null) => {
    setMinPrice(min);
    setMaxPrice(max);
    updateURL(selectedCategory, selectedFormat, min, max);
  };

  const clearFilters = () => {
    setSelectedCategory("");
    setSelectedFormat("");
    setMinPrice(null);
    setMaxPrice(null);
    setSelectedRating(null);
    setSelectedReleasePeriod("");
    router.push(`/search?q=${searchInput}`);
    setShowMobileFilters(false);
  };

  const handleRatingChange = (rating: number | null) => {
    setSelectedRating(rating);
    const params = new URLSearchParams();
    if (searchInput) params.set("q", searchInput);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedFormat) params.set("format", selectedFormat);
    if (minPrice) params.set("minPrice", minPrice.toString());
    if (maxPrice) params.set("maxPrice", maxPrice.toString());
    if (rating) params.set("minRating", rating.toString());
    if (selectedReleasePeriod) params.set("release", selectedReleasePeriod);
    router.push(`/search?${params.toString()}`);
  };

  const handleReleasePeriodChange = (period: string) => {
    setSelectedReleasePeriod(period);
    const params = new URLSearchParams();
    if (searchInput) params.set("q", searchInput);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedFormat) params.set("format", selectedFormat);
    if (minPrice) params.set("minPrice", minPrice.toString());
    if (maxPrice) params.set("maxPrice", maxPrice.toString());
    if (selectedRating) params.set("minRating", selectedRating.toString());
    if (period) params.set("release", period);
    router.push(`/search?${params.toString()}`);
  };

  // Track product click
  const handleProductClick = async (product: Product, position: number) => {
    try {
      await fetch("/api/search/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query,
          productId: product.id,
          position,
        }),
      });
    } catch {
      // Silent fail
    }
  };

  const totalResults = products.length + bundles.length;
  const hasFilters =
    selectedCategory ||
    selectedFormat ||
    minPrice ||
    maxPrice ||
    selectedRating ||
    selectedReleasePeriod;

  // Sort products based on selected sort option
  const sortedProducts = [...products].sort((a, b) => {
    switch (sortBy) {
      case "price-low":
        return a.price - b.price;
      case "price-high":
        return b.price - a.price;
      case "newest":
        return 0; // Already sorted by created_at from API
      case "featured":
      default:
        return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
    }
  });

  // Paginated products for display
  const displayedProducts = sortedProducts.slice(0, displayCount);
  const hasMoreProducts = sortedProducts.length > displayCount;

  const handleLoadMore = () => {
    setDisplayCount((prev) => prev + perPage);
  };

  // Filter suggestions based on input
  useEffect(() => {
    if (!searchInput) {
      setSuggestions([]);
      return;
    }
    const normalizedInput = searchInput.toLowerCase();
    const matching = [...recentSearches, ...popularSearches]
      .filter((s) => s.includes(normalizedInput) && s !== normalizedInput)
      .slice(0, 5);
    setSuggestions(matching);
  }, [searchInput, recentSearches, popularSearches]);

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Search Header */}
          <motion.div
            className="mb-8"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.4 }}
          >
            <form onSubmit={handleSearch} className="relative max-w-2xl">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#1a1a1a]/40" />
                <Input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() =>
                    setTimeout(() => setShowSuggestions(false), 200)
                  }
                  placeholder="Search products and bundles..."
                  className="pl-12 pr-24 py-6 text-lg rounded-full border-gray-200/60 bg-white/70 backdrop-blur-sm"
                />
                <Button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-6 rounded-full bg-[#CB0000] hover:bg-[#6900FF] font-bold"
                >
                  Search
                </Button>
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions &&
                !searchInput &&
                (recentSearches.length > 0 || popularSearches.length > 0) && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50">
                    {recentSearches.length > 0 && (
                      <div className="p-3">
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                          <Clock className="w-3 h-3" />
                          Recent Searches
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {recentSearches.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                setSearchInput(s);
                                router.push(
                                  `/search?q=${encodeURIComponent(s)}`
                                );
                              }}
                              className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700 hover:bg-gray-200"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    {popularSearches.length > 0 && (
                      <div className="p-3 border-t border-gray-100">
                        <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
                          <TrendingUp className="w-3 h-3" />
                          Trending
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {popularSearches.map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => {
                                setSearchInput(s);
                                router.push(
                                  `/search?q=${encodeURIComponent(s)}`
                                );
                              }}
                              className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700 hover:bg-gray-200"
                            >
                              {s}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* Autocomplete suggestions */}
              {showSuggestions && searchInput && suggestions.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden z-50">
                  {suggestions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setSearchInput(s);
                        router.push(`/search?q=${encodeURIComponent(s)}`);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </form>
          </motion.div>

          {/* Results Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              {query ? (
                <h1 className="font-heading text-2xl font-bold text-[#070707]">
                  {loading
                    ? "Searching..."
                    : `${totalResults} result${totalResults !== 1 ? "s" : ""} for "${query}"`}
                </h1>
              ) : (
                <h1 className="font-heading text-2xl font-bold text-[#070707]">
                  All Products
                </h1>
              )}
              {hasFuzzyMatch && !loading && (
                <p className="text-sm text-gray-500 mt-1">
                  Showing results including similar matches
                </p>
              )}
            </div>
            <Button
              variant="outline"
              onClick={() => setShowMobileFilters(!showMobileFilters)}
              className="lg:hidden flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {hasFilters && (
                <span className="bg-[#CB0000] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {(selectedCategory ? 1 : 0) +
                    (selectedFormat ? 1 : 0) +
                    (minPrice || maxPrice ? 1 : 0)}
                </span>
              )}
            </Button>
          </div>

          <div className="grid lg:grid-cols-[280px_1fr] gap-8">
            {/* Sidebar Facets - Desktop */}
            <aside className="hidden lg:block">
              {facets && (
                <SearchFacets
                  categories={facets.categories}
                  formats={facets.formats}
                  priceRange={facets.price}
                  selectedCategory={selectedCategory}
                  selectedFormat={selectedFormat}
                  minPrice={minPrice}
                  maxPrice={maxPrice}
                  selectedRating={selectedRating}
                  selectedReleasePeriod={selectedReleasePeriod}
                  onCategoryChange={handleCategoryChange}
                  onFormatChange={handleFormatChange}
                  onPriceChange={handlePriceChange}
                  onRatingChange={handleRatingChange}
                  onReleasePeriodChange={handleReleasePeriodChange}
                  onClearAll={clearFilters}
                />
              )}
            </aside>

            {/* Mobile Filters */}
            {showMobileFilters && facets && (
              <div className="lg:hidden fixed inset-0 z-50 bg-black/50">
                <div className="absolute right-0 top-0 bottom-0 w-80 bg-white overflow-y-auto">
                  <div className="flex items-center justify-between p-4 border-b">
                    <h3 className="font-heading font-bold">Filters</h3>
                    <button onClick={() => setShowMobileFilters(false)}>
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                  <SearchFacets
                    categories={facets.categories}
                    formats={facets.formats}
                    priceRange={facets.price}
                    selectedCategory={selectedCategory}
                    selectedFormat={selectedFormat}
                    minPrice={minPrice}
                    maxPrice={maxPrice}
                    selectedRating={selectedRating}
                    selectedReleasePeriod={selectedReleasePeriod}
                    onCategoryChange={(cat) => {
                      handleCategoryChange(cat);
                      setShowMobileFilters(false);
                    }}
                    onFormatChange={(fmt) => {
                      handleFormatChange(fmt);
                      setShowMobileFilters(false);
                    }}
                    onPriceChange={(min, max) => {
                      handlePriceChange(min, max);
                      setShowMobileFilters(false);
                    }}
                    onRatingChange={(rating) => {
                      handleRatingChange(rating);
                      setShowMobileFilters(false);
                    }}
                    onReleasePeriodChange={(period) => {
                      handleReleasePeriodChange(period);
                      setShowMobileFilters(false);
                    }}
                    onClearAll={clearFilters}
                    className="border-0 rounded-none"
                  />
                </div>
              </div>
            )}

            {/* Results */}
            <div>
              {loading ? (
                <div className="glass-content-card p-12 flex items-center justify-center">
                  <Loader2 className="w-10 h-10 text-[#CB0000] animate-spin" />
                </div>
              ) : totalResults === 0 ? (
                <div className="glass-content-card p-12 text-center">
                  <div className="w-20 h-20 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-4">
                    <Package className="w-10 h-10 text-[#1a1a1a]/30" />
                  </div>
                  <h2 className="font-heading text-xl font-bold text-[#070707] mb-2">
                    No results found
                  </h2>
                  <p className="text-[#1a1a1a]/60 mb-6">
                    Try adjusting your search or filters to find what
                    you&apos;re looking for.
                  </p>
                  {popularSearches.length > 0 && (
                    <div className="mb-6">
                      <p className="text-sm text-gray-500 mb-2">
                        Popular searches:
                      </p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {popularSearches.slice(0, 5).map((s) => (
                          <Link
                            key={s}
                            href={`/search?q=${encodeURIComponent(s)}`}
                            className="px-3 py-1 bg-gray-100 rounded-full text-sm text-gray-700 hover:bg-gray-200"
                          >
                            {s}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                  <Link href="/shop">
                    <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-8">
                      Browse All Products
                    </Button>
                  </Link>
                </div>
              ) : (
                <>
                  {/* Results Toolbar */}
                  <div className="bg-white/80 backdrop-blur-sm rounded-xl border border-gray-100 p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <span className="font-medium">
                        Showing{" "}
                        <span className="text-[#070707] font-bold">
                          {Math.min(
                            displayCount,
                            products.length + bundles.length
                          )}
                        </span>{" "}
                        of{" "}
                        <span className="text-[#070707] font-bold">
                          {totalResults}
                        </span>{" "}
                        results
                      </span>
                      {bundles.length > 0 && (
                        <span className="text-gray-400">
                          ({bundles.length} bundles, {products.length} products)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      {/* Sort Dropdown */}
                      <div className="relative">
                        <select
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value)}
                          className="appearance-none bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 pr-8 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20"
                        >
                          <option value="featured">Featured</option>
                          <option value="price-low">Price: Low to High</option>
                          <option value="price-high">Price: High to Low</option>
                          <option value="newest">Newest</option>
                        </select>
                        <ArrowUpDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                      </div>

                      {/* Per Page Dropdown */}
                      <div className="relative hidden sm:block">
                        <select
                          value={perPage}
                          onChange={(e) => {
                            setPerPage(Number(e.target.value));
                            setDisplayCount(Number(e.target.value));
                          }}
                          className="appearance-none bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 pr-8 text-sm font-medium text-gray-700 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-[#CB0000]/20"
                        >
                          <option value={12}>12 per page</option>
                          <option value={24}>24 per page</option>
                          <option value={48}>48 per page</option>
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                      </div>

                      {/* View Toggle */}
                      <div className="flex items-center bg-gray-50 border border-gray-200 rounded-lg p-1">
                        <button
                          onClick={() => setViewMode("grid")}
                          className={`p-1.5 rounded-md transition-colors ${
                            viewMode === "grid"
                              ? "bg-white shadow-sm text-[#CB0000]"
                              : "text-gray-400 hover:text-gray-600"
                          }`}
                        >
                          <Grid3X3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setViewMode("list")}
                          className={`p-1.5 rounded-md transition-colors ${
                            viewMode === "list"
                              ? "bg-white shadow-sm text-[#CB0000]"
                              : "text-gray-400 hover:text-gray-600"
                          }`}
                        >
                          <List className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Active Filters */}
                  {hasFilters && (
                    <div className="flex flex-wrap gap-2 mb-6">
                      {selectedCategory && (
                        <button
                          onClick={() => handleCategoryChange("")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#CB0000]/10 text-[#CB0000] rounded-full text-sm font-medium hover:bg-[#CB0000]/20 transition-colors"
                        >
                          {facets?.categories.find(
                            (c) => c.value === selectedCategory
                          )?.label || selectedCategory}
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {selectedFormat && (
                        <button
                          onClick={() => handleFormatChange("")}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-purple-500/10 text-purple-600 rounded-full text-sm font-medium hover:bg-purple-500/20 transition-colors"
                        >
                          {facets?.formats.find(
                            (f) => f.value === selectedFormat
                          )?.label || selectedFormat}
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {(minPrice || maxPrice) && (
                        <button
                          onClick={() => handlePriceChange(null, null)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-green-500/10 text-green-600 rounded-full text-sm font-medium hover:bg-green-500/20 transition-colors"
                        >
                          ${minPrice || 0} - ${maxPrice || "∞"}
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      {selectedRating && (
                        <button
                          onClick={() => handleRatingChange(null)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-yellow-500/10 text-yellow-600 rounded-full text-sm font-medium hover:bg-yellow-500/20 transition-colors"
                        >
                          {selectedRating}+ Stars
                          <X className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        onClick={clearFilters}
                        className="text-sm text-gray-500 hover:text-[#CB0000] underline"
                      >
                        Clear all
                      </button>
                    </div>
                  )}

                  {/* Bundles Section */}
                  {bundles.length > 0 && (
                    <div className="mb-10">
                      <h2 className="font-heading text-lg font-bold text-[#070707] mb-4 flex items-center gap-2">
                        <span className="w-1 h-6 bg-purple-500 rounded-full"></span>
                        Bundles ({bundles.length})
                      </h2>
                      <div
                        className={
                          viewMode === "grid"
                            ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6"
                            : "space-y-4"
                        }
                      >
                        {bundles.map((bundle) => (
                          <Link
                            key={bundle.id}
                            href={`/bundles/${bundle.slug}`}
                            className={`group bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all ${
                              viewMode === "list" ? "flex" : ""
                            }`}
                          >
                            <div
                              className={`relative ${viewMode === "list" ? "w-40 h-28 shrink-0" : "aspect-video"} bg-gray-100`}
                            >
                              {bundle.image_url ? (
                                <Image
                                  src={bundle.image_url}
                                  alt={bundle.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex items-center justify-center h-full">
                                  <Package className="w-12 h-12 text-gray-300" />
                                </div>
                              )}
                              <span className="absolute top-3 left-3 bg-purple-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                Bundle
                              </span>
                            </div>
                            <div className="p-4 flex-1">
                              <h3 className="font-heading font-bold text-[#070707] group-hover:text-[#6900FF] transition-colors">
                                {bundle.name}
                              </h3>
                              <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                                {bundle.short_description}
                              </p>
                              <p className="font-heading font-bold text-[#CB0000] mt-2">
                                ${bundle.price}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Products Section */}
                  {displayedProducts.length > 0 && (
                    <div>
                      <h2 className="font-heading text-lg font-bold text-[#070707] mb-4 flex items-center gap-2">
                        <span className="w-1 h-6 bg-[#CB0000] rounded-full"></span>
                        Products ({products.length})
                      </h2>
                      <div
                        className={
                          viewMode === "grid"
                            ? "grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6"
                            : "space-y-4"
                        }
                      >
                        {displayedProducts.map((product, idx) => (
                          <Link
                            key={product.id}
                            href={`/product/${product.slug}`}
                            onClick={() => handleProductClick(product, idx)}
                            className={`group bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all ${
                              viewMode === "list" ? "flex" : ""
                            }`}
                          >
                            <div
                              className={`relative ${viewMode === "list" ? "w-40 h-28 shrink-0" : "aspect-4/3"} bg-gray-100`}
                            >
                              {product.image_url ? (
                                <Image
                                  src={product.image_url}
                                  alt={product.name}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex items-center justify-center h-full">
                                  <Package className="w-12 h-12 text-gray-300" />
                                </div>
                              )}
                              {product.featured && (
                                <span className="absolute top-3 left-3 bg-[#CB0000] text-white text-xs font-bold px-2 py-1 rounded-full">
                                  Featured
                                </span>
                              )}
                            </div>
                            <div className="p-4 flex-1">
                              {(product.category_label ||
                                product.format_label) && (
                                <div className="flex flex-wrap gap-2 mb-2">
                                  {product.category_label && (
                                    <span className="text-xs text-[#6900FF] font-medium">
                                      {product.category_label}
                                    </span>
                                  )}
                                  {product.format_label && (
                                    <span className="text-xs text-gray-500">
                                      {product.format_label}
                                    </span>
                                  )}
                                </div>
                              )}
                              <h3 className="font-heading font-bold text-[#070707] group-hover:text-[#CB0000] transition-colors">
                                {product.name}
                              </h3>
                              {product.short_description && (
                                <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                                  {product.short_description}
                                </p>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <span className="font-heading font-bold text-[#CB0000]">
                                  ${product.price}
                                </span>
                                {product.original_price &&
                                  product.original_price > product.price && (
                                    <span className="text-sm text-gray-400 line-through">
                                      ${product.original_price}
                                    </span>
                                  )}
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>

                      {/* Load More Button */}
                      {hasMoreProducts && (
                        <div className="mt-10 text-center">
                          <Button
                            onClick={handleLoadMore}
                            variant="outline"
                            className="rounded-full px-8 py-6 text-base font-bold border-2 border-[#CB0000] text-[#CB0000] hover:bg-[#CB0000] hover:text-white transition-colors"
                          >
                            Load More Products
                            <span className="ml-2 text-sm opacity-70">
                              ({sortedProducts.length - displayCount} remaining)
                            </span>
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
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
