"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Search,
  Loader2,
  ArrowRight,
  SlidersHorizontal,
  X,
  TrendingUp,
  Flame,
  Store,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Product } from "@/lib/data/products";
import { ProductCard } from "@/components/products/ProductCard";
import { Pagination, PageSizeSelector } from "@/components/ui/pagination";
import { HeroOrbs } from "@/components/shared/PageAnimations";

// Convert DB product to Product type
function dbProductToProduct(p: Record<string, unknown>): Product {
  return {
    id: String(p.id),
    slug: String(p.slug),
    name: String(p.name),
    description: String(p.description || ""),
    shortDescription: String(p.short_description || ""),
    price: Number(p.price),
    originalPrice: p.original_price ? Number(p.original_price) : undefined,
    paddlePriceId: String(p.paddle_price_id || ""),
    category: p.category as Product["category"],
    categoryLabel: String(p.category_label || p.category),
    format: p.format as Product["format"],
    formatLabel: String(p.format_label || p.format),
    image: String(p.image_url || "/products/default.png"),
    featured: Boolean(p.featured),
    bestseller: Boolean(p.bestseller),
    isSubscriberExclusive: Boolean(p.is_subscriber_exclusive),
    specs: (Array.isArray(p.specs) ? p.specs : []).map(
      (s: Record<string, unknown>) => ({
        icon: String(s.icon || "FileText"),
        label: String(s.label || ""),
        value: String(s.value || ""),
      })
    ),
    features: Array.isArray(p.features) ? p.features.map(String) : [],
    whatYouGet: Array.isArray(p.what_you_get) ? p.what_you_get.map(String) : [],
    faq: (Array.isArray(p.faq) ? p.faq : []).map(
      (f: Record<string, unknown>) => ({
        question: String(f.question || ""),
        answer: String(f.answer || ""),
      })
    ),
    downloadUrl: String(p.download_url || ""),
  };
}

export default function ShopPage() {
  const searchParams =
    typeof window !== "undefined"
      ? new URLSearchParams(window.location.search)
      : null;
  const initialCategory = searchParams?.get("category") || "all";

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [formatFilter, setFormatFilter] = useState("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 200]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [productRatings, setProductRatings] = useState<
    Record<string, { rating: number; count: number }>
  >({});
  const [isSubscriber, setIsSubscriber] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Fetch subscription status
  useEffect(() => {
    fetch("/api/subscription")
      .then((res) => res.json())
      .then((data) => {
        if (data.isSubscriber) {
          setIsSubscriber(true);
        }
      })
      .catch(() => {});
  }, []);

  // Fetch products from database
  useEffect(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        if (data.products && Array.isArray(data.products)) {
          const converted = data.products.map(dbProductToProduct);
          setProducts(converted);
          // Set max price based on products
          const maxPrice = Math.max(
            ...converted.map((p: Product) => p.price),
            200
          );
          setPriceRange([0, Math.ceil(maxPrice / 10) * 10]);
          // Fetch ratings for all products
          converted.forEach((p: Product) => {
            fetch(`/api/reviews?productId=${p.id}&limit=1`)
              .then((res) => res.json())
              .then((reviewData) => {
                if (reviewData.stats) {
                  setProductRatings((prev) => ({
                    ...prev,
                    [p.id]: {
                      rating: reviewData.stats.averageRating,
                      count: reviewData.stats.totalReviews,
                    },
                  }));
                }
              })
              .catch(() => {});
          });
        } else if (Array.isArray(data)) {
          const converted = data.map(dbProductToProduct);
          setProducts(converted);
        }
      })
      .catch((err) => console.error("Error fetching products:", err))
      .finally(() => setIsLoading(false));
  }, []);

  // Get max price for slider
  const maxPrice = useMemo(() => {
    if (products.length === 0) return 200;
    return Math.ceil(Math.max(...products.map((p) => p.price)) / 10) * 10;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Featured filter
      if (featuredOnly && !product.featured) {
        return false;
      }
      // Category filter
      if (categoryFilter !== "all" && product.category !== categoryFilter) {
        return false;
      }
      // Format filter
      if (formatFilter !== "all" && product.format !== formatFilter) {
        return false;
      }
      // Price filter
      if (product.price < priceRange[0] || product.price > priceRange[1]) {
        return false;
      }
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        if (
          !product.name.toLowerCase().includes(query) &&
          !product.description.toLowerCase().includes(query)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    products,
    featuredOnly,
    categoryFilter,
    formatFilter,
    priceRange,
    searchQuery,
  ]);

  // Pagination calculations
  const totalPages = Math.ceil(filteredProducts.length / pageSize);
  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, currentPage, pageSize]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [categoryFilter, formatFilter, searchQuery, priceRange, featuredOnly]);

  // Dynamic categories extracted from products
  const categories = useMemo(() => {
    // Get unique categories from products
    const categoryMap = new Map<string, { label: string; count: number }>();

    products.forEach((product) => {
      const existing = categoryMap.get(product.category);
      if (existing) {
        existing.count += 1;
      } else {
        categoryMap.set(product.category, {
          label: product.categoryLabel || product.category,
          count: 1,
        });
      }
    });

    // Convert to array and sort by count (descending)
    const dynamicCategories = Array.from(categoryMap.entries())
      .map(([id, data]) => ({ id, label: data.label, count: data.count }))
      .sort((a, b) => b.count - a.count);

    return [
      { id: "all", label: "All Products", count: products.length },
      ...dynamicCategories,
    ];
  }, [products]);

  // Dynamic formats from products
  const availableFormats = useMemo(() => {
    // Build format data from products
    const formatMap = new Map<string, { label: string; count: number }>();

    products.forEach((product) => {
      const existing = formatMap.get(product.format);
      if (existing) {
        existing.count += 1;
      } else {
        formatMap.set(product.format, {
          label: product.formatLabel || product.format,
          count: 1,
        });
      }
    });

    // Convert to array and sort by count (descending)
    const dynamicFormats = Array.from(formatMap.entries())
      .map(([id, data]) => ({ id, label: data.label, count: data.count }))
      .sort((a, b) => b.count - a.count);

    return [
      { id: "all", label: "All Formats", count: products.length },
      ...dynamicFormats,
    ];
  }, [products]);

  const hasActiveFilters =
    featuredOnly ||
    categoryFilter !== "all" ||
    formatFilter !== "all" ||
    priceRange[0] > 0 ||
    priceRange[1] < maxPrice ||
    searchQuery;

  const clearFilters = () => {
    setFeaturedOnly(false);
    setCategoryFilter("all");
    setFormatFilter("all");
    setPriceRange([0, maxPrice]);
    setSearchQuery("");
  };

  // Sync filters to URL
  useEffect(() => {
    if (typeof window === "undefined") return;

    const params = new URLSearchParams();
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (formatFilter !== "all") params.set("format", formatFilter);
    if (searchQuery) params.set("q", searchQuery);

    const newUrl = params.toString()
      ? `${window.location.pathname}?${params.toString()}`
      : window.location.pathname;

    if (
      window.location.search !== `?${params.toString()}` &&
      !(window.location.search === "" && params.toString() === "")
    ) {
      window.history.replaceState({}, "", newUrl);
    }
  }, [categoryFilter, formatFilter, searchQuery]);

  // Filter sidebar content
  const filtersContent = (
    <div className="space-y-6">
      {/* Featured Toggle */}
      <div>
        <button
          onClick={() => setFeaturedOnly(!featuredOnly)}
          className={`w-full flex items-center justify-between px-3 py-3 rounded-lg font-semibold text-[16px] transition-all border-2 ${
            featuredOnly
              ? "bg-[#F5A623]/10 text-gray-800 border-[#F5A623]"
              : "text-gray-800 bg-gray-50 border-gray-200 hover:border-[#F5A623] hover:bg-[#F5A623]/10"
          }`}
        >
          <span className="flex items-center gap-2">
            <Flame
              className={`w-4 h-4 ${featuredOnly ? "fill-[#F5A623] stroke-[#F5A623]" : ""}`}
            />
            Featured Products
          </span>
          <span
            className={`text-sm px-2 py-0.5 rounded-full ${
              featuredOnly
                ? "bg-white/20 border-gray-300 border"
                : "bg-gray-100 border"
            }`}
          >
            {products.filter((p) => p.featured).length}
          </span>
        </button>
      </div>

      {/* Categories */}
      <div>
        <h3 className="font-heading font-semibold text-base tracking-wide text-gray-700 mb-3">
          Categories Filter
        </h3>
        <div className="space-y-1.5">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setCategoryFilter(category.id)}
              className={`w-full flex items-center font-medium justify-between px-3 py-2 rounded-lg text-[15px] transition-colors ${
                categoryFilter === category.id
                  ? "bg-zh-primary text-white"
                  : "text-gray-800 hover:bg-gray-100"
              }`}
            >
              <span>{category.label}</span>
              <span
                className={`text-sm ${
                  categoryFilter === category.id
                    ? "text-white/90"
                    : "text-gray-700"
                }`}
              >
                {category.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Formats */}
      <div>
        <h3 className="font-heading font-semibold text-base tracking-wide text-gray-700 mb-3">
          Formats Filter
        </h3>
        <div className="space-y-1.5">
          {availableFormats.map((format) => (
            <button
              key={format.id}
              onClick={() => setFormatFilter(format.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium text-[15px] transition-colors ${
                formatFilter === format.id
                  ? "bg-purple-600 text-white"
                  : "text-gray-800 hover:bg-gray-100"
              }`}
            >
              <span>{format.label}</span>
              <span
                className={`text-sm ${
                  formatFilter === format.id ? "text-white/90" : "text-gray-700"
                }`}
              >
                {format.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="font-heading font-semibold text-base tracking-wide text-gray-700 mb-3">
          Price Range
        </h3>
        <div className="space-y-4 px-1">
          <Slider
            value={priceRange}
            onValueChange={(value) => setPriceRange(value as [number, number])}
            min={0}
            max={maxPrice}
            step={5}
            className="w-full"
          />
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-zh-headline">
              ${priceRange[0]}
            </span>
            <span className="text-gray-500">to</span>
            <span className="font-medium text-zh-headline">
              ${priceRange[1]}
            </span>
          </div>
        </div>
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="outline"
          onClick={clearFilters}
          className="w-full border-zh-primary text-zh-primary hover:bg-zh-primary hover:text-white"
        >
          <X className="w-4 h-4 mr-2" />
          Clear all Filters
        </Button>
      )}
    </div>
  );

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pt-25 pb-10 min-h-screen glass-page-section">
        {/* Gradient Orbs Background */}
        <HeroOrbs />
        {/* Page Header */}
        <PageHeader
          icon={Store}
          title="Explore"
          gradientTitle="Products"
          subtitle="Battle-tested digital tools to eliminate complexity and accelerate your growth."
          showSearch={true}
          searchPlaceholder="Search through the library for products..."
          searchValue={searchQuery}
          onSearchChange={setSearchQuery}
        >
          {/* Mobile Filter Button */}
          <div className="flex items-center justify-end gap-2 mt-4 lg:hidden">
            <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
              <SheetTrigger asChild className="lg:hidden">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="w-2 h-2 bg-zh-primary rounded-full" />
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] bg-white">
                <SheetHeader className="mb-6">
                  <SheetTitle className="font-heading">Filters</SheetTitle>
                </SheetHeader>
                {filtersContent}
              </SheetContent>
            </Sheet>
          </div>
        </PageHeader>

        {/* Products Content */}
        <div className="max-w-[1440px] mx-auto w-[95%] px-5 pt-2 pb-8">
          <div className="flex gap-8">
            {/* Desktop Sidebar Filters */}
            <aside className="hidden lg:block w-[290px] shrink-0">
              <div className="glass-content-card">
                <motion.div
                  className="sticky top-28 bg-white rounded-xl p-5 shadow-sm border"
                  initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                  transition={{ duration: 0.5, delay: 0.1 }}
                >
                  <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2 text-zh-headline">
                    <SlidersHorizontal className="w-5 h-5 text-zh-primary" />
                    Filters
                  </h2>
                  {filtersContent}
                </motion.div>
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1">
              {/* Results Info */}
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-4">
                  <p className="text-sm text-gray-600">
                    Showing{" "}
                    <span className="font-semibold text-zh-headline">
                      {paginatedProducts.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-zh-headline">
                      {filteredProducts.length}
                    </span>{" "}
                    {filteredProducts.length === 1 ? "product" : "products"}
                  </p>
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="text-sm text-zh-primary hover:underline flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      Clear filters
                    </button>
                  )}
                </div>
                <PageSizeSelector
                  pageSize={pageSize}
                  options={[12, 24, 48]}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                  className="hidden sm:flex"
                />
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-32">
                  <div className="text-center">
                    <Loader2 className="w-12 h-12 text-zh-primary animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Loading products...</p>
                  </div>
                </div>
              ) : filteredProducts.length > 0 ? (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {paginatedProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      variant="default"
                      isSubscriber={isSubscriber}
                      rating={productRatings[product.id]?.rating}
                      reviewCount={productRatings[product.id]?.count}
                    />
                  ))}
                </div>
              ) : (
                /* No Results */
                <div className="text-center py-20">
                  <div className="w-25 h-25 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-12.5 h-12.5 text-gray-500" />
                  </div>
                  <h3 className="font-heading font-bold text-2xl text-zh-headline mb-2">
                    No products found!
                  </h3>
                  <p className="text-gray-600 mb-6 mx-auto text-lg max-w-xl">
                    We could not find a product for that keyword. Try another
                    keyword or browse the full product library.
                  </p>
                  <Button
                    onClick={clearFilters}
                    className="bg-zh-primary hover:bg-purple-600 text-white font-semibold"
                  >
                    Clear Filters
                  </Button>
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <p className="text-sm text-gray-500">
                    Page {currentPage} of {totalPages}
                  </p>
                  <Pagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Featured Bundle CTA */}
        <motion.div
          className="relative z-10 px-6 py-2 mt-1"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
        >
          <div className="shadow-sm max-w-[1440px] mx-auto w-[95%] glass-cta-section rounded-3xl p-8 md:p-12 border border-gray-200/60">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="max-w-[80%]">
                <div className="flex items-center gap-2 mb-3">
                  <div className="bg-zh-primary/2.5 border border-zh-primary/10 rounded-lg px-4 py-2">
                    <div className="flex items-center gap-2 font-bold text-xl">
                      <TrendingUp className="w-5 h-5 text-zh-primary mr-1" />
                      <span className="text-zh-primary ">Save up to 85%</span>
                    </div>
                  </div>
                </div>
                <div className="max-w-[80%]">
                  <h3 className="font-heading text-2xl md:text-3xl font-bold text-zh-headline mb-2">
                    Complete Systems.{" "}
                    <span className="gradient-text">Zero Guesswork.</span>
                  </h3>
                  <p className="text-(--zh-body)/70 text-lg font-medium mb-1">
                    Individual tools fix leaks. Systems build empires. Save up
                    to 85% instantly when you buy our curated stacks designed to
                    dominate specific domains.
                  </p>
                </div>
              </div>

              <Link href="/bundles">
                <Button
                  size="lg"
                  className="bg-zh-primary hover:bg-purple-600 text-white font-bold px-8 group"
                >
                  Explore Bundles
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>

      <Footer />
    </>
  );
}
