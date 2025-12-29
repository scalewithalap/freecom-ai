"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  Search,
  Loader2,
  LayoutGrid,
  List,
  ShoppingCart,
  Star,
  Package,
  ArrowRight,
  SlidersHorizontal,
  X,
  Plus,
  TrendingUp,
  Eye,
  Crown,
  Lock,
  Sparkles,
  Flame,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Product } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart-store";
import { RecentlyViewedSection } from "@/components/products/RecentlyViewedSection";
import { QuickViewModal } from "@/components/products/QuickViewModal";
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
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(
    null
  );
  const { addItem, isInCart } = useCartStore();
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

  const handleAddToCart = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product);
  };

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
                  ? "bg-[#CB0000] text-white"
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
                  ? "bg-[#6900FF] text-white"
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
            <span className="font-medium text-[#070707]">${priceRange[0]}</span>
            <span className="text-gray-500">to</span>
            <span className="font-medium text-[#070707]">${priceRange[1]}</span>
          </div>
        </div>
      </div>

      {/* Clear Filters */}
      {hasActiveFilters && (
        <Button
          variant="outline"
          onClick={clearFilters}
          className="w-full border-[#CB0000] text-[#CB0000] hover:bg-[#CB0000] hover:text-white"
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
        <div className="relative z-10 glass-hero-section px-4 sm:px-6 py-2">
          <motion.div
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="glass-content-card w-[95%] mx-4 sm:mx-6 lg:mx-8 mt-4 mb-4 rounded-2xl max-w-[1440px] xl:mx-auto">
              <div className="p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center">
                        <Sparkles className="w-5 h-5 text-[#CB0000]" />
                      </div>
                      <h1 className="gradient-text font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                        Products
                      </h1>
                    </div>
                    <p className="text-[#1a1a1a]/70 mt-1 text-lg">
                      Battle-tested digital tools to eliminate complexity and
                      accelerate your growth.
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Search Box */}
                    <div className="relative w-full md:w-85">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Search through the library for products..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 bg-gray-50 border-gray-200"
                      />
                    </div>

                    {/* View Toggle */}
                    <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
                      <button
                        onClick={() => setViewMode("grid")}
                        className={`p-2 rounded-md transition-colors ${
                          viewMode === "grid"
                            ? "bg-white text-[#070707] shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        aria-label="Grid view"
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setViewMode("list")}
                        className={`p-2 rounded-md transition-colors ${
                          viewMode === "list"
                            ? "bg-white text-[#070707] shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        aria-label="List view"
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* View Toggle + Mobile Filter */}
                <div className="flex items-center justify-end gap-2 mt-4 lg:hidden">
                  {/* Mobile Filter Button */}
                  <Sheet
                    open={mobileFiltersOpen}
                    onOpenChange={setMobileFiltersOpen}
                  >
                    <SheetTrigger asChild className="lg:hidden">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-2"
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        Filters
                        {hasActiveFilters && (
                          <span className="w-2 h-2 bg-[#CB0000] rounded-full" />
                        )}
                      </Button>
                    </SheetTrigger>
                    <SheetContent side="left" className="w-[280px] bg-white">
                      <SheetHeader className="mb-6">
                        <SheetTitle className="font-heading">
                          Filters
                        </SheetTitle>
                      </SheetHeader>
                      {filtersContent}
                    </SheetContent>
                  </Sheet>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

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
                  <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2 text-[#070707]">
                    <SlidersHorizontal className="w-5 h-5 text-[#CB0000]" />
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
                    <span className="font-semibold text-[#070707]">
                      {paginatedProducts.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-[#070707]">
                      {filteredProducts.length}
                    </span>{" "}
                    {filteredProducts.length === 1 ? "product" : "products"}
                  </p>
                  {hasActiveFilters && (
                    <button
                      onClick={clearFilters}
                      className="text-sm text-[#CB0000] hover:underline flex items-center gap-1"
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
                    <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Loading products...</p>
                  </div>
                </div>
              ) : filteredProducts.length > 0 ? (
                viewMode === "grid" ? (
                  /* Grid View */
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {paginatedProducts.map((product) => {
                      const inCart = isInCart(product.id);
                      const discount = product.originalPrice
                        ? Math.round(
                            (1 - product.price / product.originalPrice) * 100
                          )
                        : 0;

                      return (
                        <Link
                          href={`/product/${product.slug}`}
                          key={product.id}
                          className="group block"
                        >
                          <div className="bg-white rounded-2xl overflow-hidden border border-gray-300 hover:shadow-xl hover:-translate-y-1 transition-all duration-300">
                            {/* Image Container */}
                            <div className="relative aspect-16/10 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
                              {/* Category Badge */}
                              <div className="absolute top-4 left-4 z-10 gap-1.5 flex flex-wrap">
                                <Badge className="bg-white/90 text-sm backdrop-blur-sm text-[#070707] border-0 font-semibold shadow-sm px-2.5 py-0.5">
                                  {product.formatLabel}
                                </Badge>
                                {product.isSubscriberExclusive && (
                                  <Badge className="bg-linear-to-r from-[#6900FF] to-[#9B4DFF] text-white text-sm border-0 font-semibold shadow-sm px-2.5 py-0.5 flex items-center gap-1">
                                    <Crown className="w-3 h-3" />
                                    Premium
                                  </Badge>
                                )}
                                {product.featured &&
                                !product.isSubscriberExclusive ? (
                                  <Badge className="bg-[#6900FF] text-white text-sm border-0 font-semibold shadow-sm px-2.5 py-0.5">
                                    Featured
                                  </Badge>
                                ) : null}
                              </div>

                              {/* Discount Badge */}
                              {discount > 0 && (
                                <div className="absolute top-4 right-4 z-10">
                                  <Badge className="bg-[#CB0000] text-white text-sm border-0 font-bold px-2.5 py-0.5">
                                    -{discount}%
                                  </Badge>
                                </div>
                              )}

                              {/* Product Image */}
                              {product.image &&
                              product.image !== "/products/default.png" ? (
                                <Image
                                  src={product.image}
                                  alt={product.name}
                                  fill
                                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <Package className="w-16 h-16 text-gray-300" />
                                </div>
                              )}

                              {/* Hover Overlay */}
                              <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                              {/* Quick View Button */}
                              <button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setQuickViewProduct(product);
                                }}
                                className="absolute top-4 right-4 z-20 w-10 h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 translate-x-4 group-hover:translate-x-0 transition-all duration-300 shadow-lg"
                                title="Quick View"
                              >
                                <Eye className="w-5 h-5 text-[#070707]" />
                              </button>

                              {/* Quick Add Button */}
                              {product.isSubscriberExclusive &&
                              !isSubscriber ? (
                                <Button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  variant="default"
                                  className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-300 bg-gray-500 hover:bg-gray-600 text-white backdrop-blur-lg font-bold text-[16px] cursor-not-allowed"
                                >
                                  <Lock className="w-5 h-5 mr-2" />
                                  Subscribe to Unlock
                                </Button>
                              ) : (
                                <Button
                                  onClick={(e) => handleAddToCart(e, product)}
                                  variant="default"
                                  className={`absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-300 ${
                                    inCart
                                      ? "text-white bg-[#6900FF] hover:text-white hover:bg-[#CB0000]"
                                      : "text-white hover:text-white bg-[#CB0000] hover:bg-[#6900FF]"
                                  } backdrop-blur-lg font-bold text-[16px]`}
                                >
                                  {inCart ? (
                                    <span className="flex items-center gap-2">
                                      <ShoppingCart className="w-6 h-6" />{" "}
                                      Already in Cart
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1.5">
                                      <Plus className="w-6 h-6" /> Add to Cart
                                    </span>
                                  )}
                                </Button>
                              )}
                            </div>

                            {/* Content */}
                            <div className="px-5 py-2.5">
                              {/* Title */}
                              <h3 className="font-heading font-bold text-lg text-[#070707] mb-0.5 line-clamp-2 group-hover:text-[#CB0000] transition-colors">
                                {product.name}
                              </h3>

                              {/* Rating */}
                              {productRatings[product.id] &&
                                productRatings[product.id].count > 0 && (
                                  <div className="flex items-center gap-1 mb-1">
                                    <div className="flex items-center">
                                      {[1, 2, 3, 4, 5].map((star) => (
                                        <Star
                                          key={star}
                                          className={`w-3.5 h-3.5 ${
                                            star <=
                                            Math.round(
                                              productRatings[product.id].rating
                                            )
                                              ? "text-yellow-400 fill-yellow-400"
                                              : "text-gray-200 fill-gray-200"
                                          }`}
                                        />
                                      ))}
                                    </div>
                                    <span className="text-xs text-gray-500">
                                      ({productRatings[product.id].count})
                                    </span>
                                  </div>
                                )}

                              <p className="mb-3 text-base text-gray-600 line-clamp-2">
                                {product.shortDescription}
                              </p>

                              {/* Stats Row */}
                              <div className="flex items-center justify-between text-sm border-t pt-2.5 pb-1">
                                <div>
                                  <span className="text-gray-700">
                                    Category
                                  </span>
                                  <p className="font-semibold text-[#070707]">
                                    {product.categoryLabel}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-2xl text-[#CB0000]">
                                    ${product.price}
                                  </span>
                                  <span className="text-gray-700 line-through text-lg">
                                    ${product.originalPrice}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  /* List View */
                  <div className="space-y-4">
                    {paginatedProducts.map((product) => {
                      const inCart = isInCart(product.id);
                      const discount = product.originalPrice
                        ? Math.round(
                            (1 - product.price / product.originalPrice) * 100
                          )
                        : 0;

                      return (
                        <Link
                          href={`/product/${product.slug}`}
                          key={product.id}
                          className="group block"
                        >
                          <div className="bg-white rounded-xl overflow-hidden border border-gray-300 hover:shadow-lg transition-all duration-300 flex">
                            {/* Image */}
                            <div className="relative w-48 shrink-0 bg-linear-to-br from-gray-100 to-gray-50">
                              {/* Featured Badge */}
                              {product.featured && (
                                <div className="absolute top-3 left-3 z-10">
                                  <Badge className="bg-[#6900FF] py-0.5 px-2.5 backdrop-blur-sm text-white border-0 text-xs font-semibold">
                                    Featured
                                  </Badge>
                                </div>
                              )}
                              {product.image &&
                              product.image !== "/products/default.png" ? (
                                <Image
                                  src={product.image}
                                  alt={product.name}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                              ) : (
                                <div className="absolute inset-0 flex items-center justify-center">
                                  <Package className="w-12 h-12 text-gray-300" />
                                </div>
                              )}
                            </div>

                            {/* Content */}
                            <div className="flex-1 py-2.5 px-5 flex flex-col justify-between">
                              <div className="flex justify-between">
                                <div>
                                  <h3 className="font-heading font-bold text-lg text-[#070707] mb-0.5 group-hover:text-[#CB0000] transition-colors">
                                    {product.name}
                                  </h3>
                                  <p className="text-base text-gray-600 line-clamp-2 max-w-xl">
                                    {product.shortDescription}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 mt-2">
                                  <span className="font-bold text-2xl text-[#CB0000]">
                                    ${product.price}
                                  </span>
                                  <span className="text-gray-700 line-through text-xl">
                                    ${product.originalPrice}
                                  </span>
                                  <Badge className="bg-[#6900FF] backdrop-blur-sm text-white border-0 text-sm font-semibold">
                                    -{discount}%
                                  </Badge>
                                </div>
                              </div>
                              <div className="flex items-center justify-between mt-4 pt-3 pb-1.5 border-t">
                                <div className="flex items-center gap-8 text-sm">
                                  <div>
                                    <span className="text-gray-600 font-semibold">
                                      Category:
                                    </span>
                                    <span className="ml-1 font-bold">
                                      {product.categoryLabel}
                                    </span>
                                  </div>
                                  <div>
                                    <span className="text-gray-600 font-semibold">
                                      Format:
                                    </span>
                                    <span className="ml-1 font-bold">
                                      {product.formatLabel}
                                    </span>
                                  </div>
                                </div>
                                <Button
                                  onClick={(e) => handleAddToCart(e, product)}
                                  variant="outline"
                                  className={`${
                                    inCart
                                      ? "text-black bg-transparent hover:text-white hover:bg-[#CB0000]"
                                      : "text-white hover:text-black bg-[#CB0000] hover:bg-transparent"
                                  } border-2 backdrop-blur-lg font-bold text-[16px]`}
                                >
                                  {inCart ? (
                                    <span className="flex items-center gap-2">
                                      <ShoppingCart className="w-6 h-6" />{" "}
                                      Already in Cart
                                    </span>
                                  ) : (
                                    <span className="flex items-center gap-1.5">
                                      <Plus className="w-6 h-6" /> Add to Cart
                                    </span>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )
              ) : (
                /* No Results */
                <div className="text-center py-20">
                  <div className="w-25 h-25 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="w-12.5 h-12.5 text-gray-500" />
                  </div>
                  <h3 className="font-heading font-bold text-2xl text-[#070707] mb-2">
                    No products found!
                  </h3>
                  <p className="text-gray-600 mb-6 mx-auto text-lg max-w-xl">
                    We could not find a product for that keyword. Try another
                    keyword or browse the full product library.
                  </p>
                  <Button
                    onClick={clearFilters}
                    className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-semibold"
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

        {/* Recently Viewed Products */}
        <RecentlyViewedSection type="products" title="Recently Viewed" />

        {/* Featured Bundle CTA */}
        <motion.div
          className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2 mt-1"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.6 }}
        >
          <div className="glass-cta-section rounded-3xl p-8 md:p-12 border border-gray-200/60">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#F5A623]/20 to-[#CB0000]/10 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-[#F5A623]" />
                  </div>
                  <span className="text-[#CB0000] font-bold text-xl">
                    Save up to 85%
                  </span>
                </div>
                <div className="max-w-[80%]">
                  <h3 className="font-heading text-2xl md:text-3xl font-bold text-[#070707] mb-2">
                    Complete Systems.{" "}
                    <span className="gradient-text">Zero Guesswork.</span>
                  </h3>
                  <p className="text-[#1a1a1a]/70 text-lg font-medium mb-1">
                    Individual tools fix leaks. Systems build empires. Save up
                    to 85% instantly when you buy our curated stacks designed to
                    dominate specific domains.
                  </p>
                </div>
              </div>
              <Link href="/bundles">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold px-8 py-6 text-lg rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group">
                  Explore Bundles
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </motion.div>
      </main>

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        isOpen={!!quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />

      <Footer />
    </>
  );
}
