"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Package,
  Check,
  Loader2,
  Star,
  ShoppingCart,
  LayoutGrid,
  List,
  Gift,
  SlidersHorizontal,
  X,
  TrendingDown,
  Flame,
  TrendingUp,
  Eye,
  Search,
  DollarSign,
  CheckCircle,
  Boxes,
  Crown,
  Lock,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useCartStore } from "@/lib/store/cart-store";
import { RecentlyViewedSection } from "@/components/products/RecentlyViewedSection";
import { BundleQuickViewModal } from "@/components/products/BundleQuickViewModal";
import { Pagination, PageSizeSelector } from "@/components/ui/pagination";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";
import { Input } from "@/components/ui/input";
import { motion, useReducedMotion } from "motion/react";
import { useSubscriptionOptional } from "@/lib/subscription/subscription-context";

interface BundleProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  original_price: number | null;
  image_url: string | null;
  format_label: string;
  short_description?: string;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  description: string;
  short_description: string;
  price: number;
  image_url: string | null;
  paddle_price_id: string | null;
  featured: boolean;
  is_subscriber_exclusive: boolean;
  bonus_content: string | null;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
}

type SortOption =
  | "default"
  | "price-low"
  | "price-high"
  | "savings"
  | "products";

export default function BundlesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"all" | "featured">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 500]);
  const [sortBy, setSortBy] = useState<SortOption>("default");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickViewBundle, setQuickViewBundle] = useState<Bundle | null>(null);
  const { addItem, isInCart } = useCartStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;
  const subscription = useSubscriptionOptional();
  const isSubscriber = subscription?.isSubscriber ?? false;

  useEffect(() => {
    async function fetchBundles() {
      try {
        const res = await fetch("/api/bundles");
        if (res.ok) {
          const data = await res.json();
          const fetchedBundles = data.bundles || [];
          setBundles(fetchedBundles);
          // Set max price
          if (fetchedBundles.length > 0) {
            const maxPrice = Math.max(
              ...fetchedBundles.map((b: Bundle) => b.price)
            );
            setPriceRange([0, Math.ceil(maxPrice / 10) * 10]);
          }
        }
      } catch (error) {
        console.error("Error fetching bundles:", error);
      }
      setLoading(false);
    }

    fetchBundles();
  }, []);

  // Get max price for slider
  const maxPrice = useMemo(() => {
    if (bundles.length === 0) return 500;
    return Math.ceil(Math.max(...bundles.map((b) => b.price)) / 10) * 10;
  }, [bundles]);

  // Filter and sort bundles
  const filteredBundles = useMemo(() => {
    let result = bundles;
    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (b) =>
          b.name.toLowerCase().includes(query) ||
          b.description.toLowerCase().includes(query) ||
          b.short_description.toLowerCase().includes(query)
      );
    }

    // Featured filter
    if (activeTab === "featured") {
      result = result.filter((b) => b.featured);
    }

    // Price filter
    result = result.filter(
      (b) => b.price >= priceRange[0] && b.price <= priceRange[1]
    );

    // Sort
    switch (sortBy) {
      case "price-low":
        result = [...result].sort((a, b) => a.price - b.price);
        break;
      case "price-high":
        result = [...result].sort((a, b) => b.price - a.price);
        break;
      case "savings":
        result = [...result].sort(
          (a, b) => b.savings_percent - a.savings_percent
        );
        break;
      case "products":
        result = [...result].sort((a, b) => b.product_count - a.product_count);
        break;
      default:
        // Default: featured first, then by savings
        result = [...result].sort((a, b) => {
          if (a.featured && !b.featured) return -1;
          if (!a.featured && b.featured) return 1;
          return b.savings_percent - a.savings_percent;
        });
    }

    return result;
  }, [bundles, searchQuery, activeTab, priceRange, sortBy]);

  const hasActiveFilters =
    priceRange[0] > 0 ||
    priceRange[1] < maxPrice ||
    sortBy !== "default" ||
    activeTab !== "all";

  // Pagination calculations
  const totalPages = Math.ceil(filteredBundles.length / pageSize);
  const paginatedBundles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBundles.slice(start, start + pageSize);
  }, [filteredBundles, currentPage, pageSize]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, priceRange, sortBy]);

  const clearFilters = () => {
    setPriceRange([0, maxPrice]);
    setSortBy("default");
    setActiveTab("all");
  };

  const handleAddToCart = (e: React.MouseEvent, bundle: Bundle) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      id: bundle.id,
      slug: bundle.slug,
      name: bundle.name,
      description: bundle.description,
      shortDescription: bundle.short_description,
      price: bundle.price,
      originalPrice: bundle.total_value,
      paddlePriceId: bundle.paddle_price_id || "",
      category: "bundle",
      categoryLabel: "Bundle",
      format: "bundle",
      formatLabel: "Bundle",
      image: bundle.image_url || "/products/bundle-default.png",
      featured: bundle.featured,
      bestseller: false,
      specs: [
        {
          label: "Products",
          value: String(bundle.product_count),
          icon: "Package",
        },
        { label: "Value", value: `$${bundle.total_value}`, icon: "DollarSign" },
        {
          label: "Savings",
          value: `${bundle.savings_percent}%`,
          icon: "TrendingDown",
        },
      ],
      features: bundle.products.map((p) => p.name),
      whatYouGet: bundle.products.map((p) => p.name),
      faq: [],
      downloadUrl: "",
    });
  };

  // Filter sidebar content
  const filtersContent = (
    <div className="space-y-6">
      {/* Featured */}
      <div>
        <div className="space-y-2">
          <button
            onClick={() => {
              setActiveTab(activeTab === "featured" ? "all" : "featured");
            }}
            className={`w-full flex items-center justify-between px-3 py-3 rounded-lg font-semibold text-[16px] transition-all border-2 ${
              activeTab === "featured"
                ? "bg-[#F5A623]/10 text-gray-800 border-[#F5A623]"
                : "text-gray-800 bg-gray-50 border-gray-200 hover:border-[#F5A623] hover:bg-[#F5A623]/10"
            }`}
          >
            <span className="flex items-center gap-2">
              <Flame className="w-4 h-4" />
              <span>Featured Bundles</span>
            </span>
            <span
              className={`text-sm px-2 py-0.5 rounded-full ${
                activeTab === "featured"
                  ? "bg-white/20 border-gray-300 border"
                  : "bg-gray-100 border"
              }`}
            >
              {filteredBundles.filter((p) => p.featured).length}
            </span>
          </button>
        </div>
      </div>

      {/* Sort By */}
      <div>
        <h3 className="font-heading font-bold text-sm uppercase tracking-wide text-gray-500 mb-3">
          Sort By
        </h3>
        <div className="space-y-2">
          {[
            { id: "default", label: "Default", icon: CheckCircle },
            { id: "savings", label: "Highest Savings", icon: DollarSign },
            { id: "products", label: "Most Products", icon: Boxes },
            { id: "price-low", label: "Price: Low to High", icon: TrendingUp },
            {
              id: "price-high",
              label: "Price: High to Low",
              icon: TrendingDown,
            },
          ].map((option) => (
            <button
              key={option.id}
              onClick={() => setSortBy(option.id as SortOption)}
              className={`w-full flex gap-2 items-center font-medium px-3 py-2 rounded-lg text-[15px] transition-colors ${
                sortBy === option.id
                  ? "bg-[#CB0000] text-white"
                  : "text-gray-800 hover:bg-gray-100"
              }`}
            >
              {option.icon && <option.icon className="w-4 h-4" />}
              <span>{option.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="font-heading font-bold text-sm uppercase tracking-wide text-gray-500 mb-3">
          Price Range
        </h3>
        <div className="space-y-4 px-1">
          <Slider
            value={priceRange}
            onValueChange={(value) => setPriceRange(value as [number, number])}
            min={0}
            max={maxPrice}
            step={10}
            className="w-full"
          />
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[#070707]">${priceRange[0]}</span>
            <span className="text-gray-400">to</span>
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
          Clear All Filters
        </Button>
      )}
    </div>
  );

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center py-32">
            <div className="glass-content-card p-12 text-center">
              <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
              <p className="text-[#1a1a1a]/60">Loading bundles...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (bundles.length === 0) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-32 text-center">
            <div className="glass-content-card p-12 max-w-md mx-auto">
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-6">
                <Package className="w-10 h-10 text-[#1a1a1a]/30" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                Bundles Coming Soon
              </h1>
              <p className="text-[#1a1a1a]/60 mb-8">
                We&apos;re crafting exclusive bundle deals. Check back soon for
                massive savings!
              </p>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-8 py-6 text-lg group">
                  Browse Products
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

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
                        <Boxes className="w-5 h-5 text-[#CB0000]" />
                      </div>
                      <h1 className="font-heading gradient-text text-3xl md:text-4xl font-bold text-[#070707]">
                        Bundles
                      </h1>
                      {/* Savings Highlight */}
                      <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-2">
                        <div className="flex items-center gap-2">
                          <Gift className="w-5 h-5 text-green-600" />
                          <span className="text-green-700 font-semibold">
                            Save up to 85%
                          </span>
                        </div>
                      </div>
                    </div>
                    <p className="text-gray-600 mt-1">
                      Get more value with our curated product bundles. Save big!
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Search Box */}
                    <div className="relative w-full md:w-85">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        type="text"
                        placeholder="Search through the library for bundles..."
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

        {/* Bundles Content */}
        <div className="max-w-[1440px] mx-auto w-[95%] px-5 pt-2 pb-8">
          <div className="flex gap-8">
            {/* Desktop Sidebar Filters */}
            <aside className="hidden lg:block w-[290px] shrink-0">
              <div className="sticky top-28 bg-white rounded-xl p-5 shadow-sm border">
                <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2">
                  <SlidersHorizontal className="w-5 h-5 text-[#CB0000]" />
                  Filters
                </h2>
                {filtersContent}
              </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1">
              {/* Results Info */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <p className="text-sm text-gray-700">
                    Showing{" "}
                    <span className="font-semibold text-[#070707]">
                      {paginatedBundles.length}
                    </span>{" "}
                    of{" "}
                    <span className="font-semibold text-[#070707]">
                      {filteredBundles.length}
                    </span>{" "}
                    {filteredBundles.length === 1 ? "bundle" : "bundles"}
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
                  options={[9, 18, 36]}
                  onPageSizeChange={(size) => {
                    setPageSize(size);
                    setCurrentPage(1);
                  }}
                  className="hidden sm:flex"
                />
              </div>

              {filteredBundles.length > 0 ? (
                viewMode === "grid" ? (
                  /* Grid View */
                  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-6">
                    {paginatedBundles.map((bundle) => {
                      const inCart = isInCart(bundle.id);

                      return (
                        <Link
                          href={`/bundles/${bundle.slug}`}
                          key={bundle.id}
                          className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                        >
                          {/* Image Container */}
                          <div className="relative aspect-16/10 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
                            {/* Featured Badge */}
                            {bundle.featured && (
                              <div className="absolute top-4 left-4 z-10">
                                <Badge className="bg-[#F5A623] text-white border-0 font-bold shadow-sm">
                                  <Star className="w-3 h-3 mr-1 fill-current" />
                                  Featured
                                </Badge>
                              </div>
                            )}

                            {/* Premium Badge */}
                            {bundle.is_subscriber_exclusive && (
                              <div
                                className={`absolute ${bundle.featured ? "top-12" : "top-4"} left-4 z-10`}
                              >
                                <Badge className="bg-purple-600 text-white border-0 font-bold shadow-sm">
                                  <Crown className="w-3 h-3 mr-1 fill-current" />
                                  Premium
                                </Badge>
                              </div>
                            )}

                            {/* Savings Badge */}
                            <div className="absolute top-4 right-4 z-10">
                              <Badge className="bg-green-500 text-white border-0 font-bold">
                                Save {bundle.savings_percent}%
                              </Badge>
                            </div>

                            {/* Bundle Image */}
                            {bundle.image_url ? (
                              <Image
                                src={bundle.image_url}
                                alt={bundle.name}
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
                                setQuickViewBundle(bundle);
                              }}
                              className="absolute top-4 left-4 z-20 w-10 h-10 bg-white/90 hover:bg-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 -translate-x-4 group-hover:translate-x-0 transition-all duration-300 shadow-lg"
                              title="Quick View"
                            >
                              <Eye className="w-5 h-5 text-[#070707]" />
                            </button>

                            {/* Quick Add Button */}
                            {bundle.is_subscriber_exclusive && !isSubscriber ? (
                              <Button
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                }}
                                className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-300 bg-purple-600 hover:bg-purple-700 text-white font-semibold cursor-not-allowed"
                                disabled
                              >
                                <Lock className="w-4 h-4 mr-2" />
                                Premium Only
                              </Button>
                            ) : (
                              <Button
                                onClick={(e) => handleAddToCart(e, bundle)}
                                className={`absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-300 ${
                                  inCart
                                    ? "bg-green-600 hover:bg-green-700"
                                    : "bg-[#CB0000] hover:bg-[#6900FF]"
                                } text-white font-semibold`}
                              >
                                <ShoppingCart className="w-4 h-4 mr-2" />
                                {inCart ? "Added to Cart" : "Add to Cart"}
                              </Button>
                            )}
                          </div>

                          {/* Content */}
                          <div className="p-5">
                            {/* Title */}
                            <h3 className="font-heading font-bold text-lg text-[#070707] mb-2 line-clamp-2 group-hover:text-[#CB0000] transition-colors">
                              {bundle.name}
                            </h3>

                            {/* Description */}
                            <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                              {bundle.short_description || bundle.description}
                            </p>

                            {/* Products Preview */}
                            <div className="flex items-center gap-2 mb-4">
                              <div className="flex -space-x-2">
                                {bundle.products
                                  .slice(0, 3)
                                  .map((product, idx) => (
                                    <div
                                      key={product.id}
                                      className="w-8 h-8 rounded-full border-2 border-white bg-gray-100 overflow-hidden"
                                      style={{ zIndex: 3 - idx }}
                                    >
                                      {product.image_url ? (
                                        <Image
                                          src={product.image_url}
                                          alt={product.name}
                                          width={32}
                                          height={32}
                                          className="object-cover w-full h-full"
                                        />
                                      ) : (
                                        <div className="w-full h-full flex items-center justify-center">
                                          <Package className="w-4 h-4 text-gray-400" />
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                {bundle.products.length > 3 && (
                                  <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                                    +{bundle.products.length - 3}
                                  </div>
                                )}
                              </div>
                              <span className="text-sm text-gray-500">
                                {bundle.product_count} products
                              </span>
                            </div>

                            {/* Stats Row */}
                            <div className="flex items-center justify-between text-sm border-t pt-4">
                              <div>
                                <span className="text-gray-500">Products</span>
                                <p className="font-medium text-[#070707]">
                                  {bundle.product_count}
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-500">Price</span>
                                <p className="font-bold text-[#070707]">
                                  ${bundle.price}
                                  <span className="text-gray-400 line-through ml-1 font-normal text-xs">
                                    ${bundle.total_value}
                                  </span>
                                </p>
                              </div>
                              <div>
                                <span className="text-gray-500">Savings</span>
                                <p>
                                  <Badge className="bg-green-100 text-green-700 border-0 text-xs">
                                    ${bundle.savings} off
                                  </Badge>
                                </p>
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
                    {paginatedBundles.map((bundle) => {
                      const inCart = isInCart(bundle.id);

                      return (
                        <div
                          key={bundle.id}
                          className="group bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg transition-all duration-300 flex"
                        >
                          {/* Image */}
                          <div className="relative w-56 shrink-0 bg-linear-to-br from-gray-100 to-gray-50">
                            {/* Featured Badge */}
                            {bundle.featured && (
                              <div className="absolute top-3 left-3 z-10">
                                <Badge className="bg-[#F5A623] text-white border-0 text-xs font-bold">
                                  <Star className="w-3 h-3 mr-1 fill-current" />
                                  Featured
                                </Badge>
                              </div>
                            )}
                            {/* Premium Badge */}
                            {bundle.is_subscriber_exclusive && (
                              <div
                                className={`absolute ${bundle.featured ? "top-10" : "top-3"} left-3 z-10`}
                              >
                                <Badge className="bg-purple-600 text-white border-0 text-xs font-bold">
                                  <Crown className="w-3 h-3 mr-1 fill-current" />
                                  Premium
                                </Badge>
                              </div>
                            )}
                            {bundle.image_url ? (
                              <Image
                                src={bundle.image_url}
                                alt={bundle.name}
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
                          <div className="flex-1 p-5 flex flex-col justify-between">
                            <div>
                              <div className="flex items-start justify-between gap-4">
                                <div>
                                  <h3 className="font-heading font-bold text-lg text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors">
                                    {bundle.name}
                                  </h3>
                                  <p className="text-sm text-gray-600 line-clamp-2">
                                    {bundle.short_description ||
                                      bundle.description}
                                  </p>
                                </div>
                                <Badge className="bg-green-100 text-green-700 border-0 shrink-0">
                                  Save {bundle.savings_percent}%
                                </Badge>
                              </div>

                              {/* Products List */}
                              <div className="mt-4 flex flex-wrap gap-2">
                                {bundle.products.slice(0, 4).map((product) => (
                                  <span
                                    key={product.id}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-md text-xs text-gray-600"
                                  >
                                    <Check className="w-3 h-3 text-green-500" />
                                    {product.name}
                                  </span>
                                ))}
                                {bundle.products.length > 4 && (
                                  <span className="inline-flex items-center px-2 py-1 bg-gray-100 rounded-md text-xs text-gray-500">
                                    +{bundle.products.length - 4} more
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center justify-between mt-4 pt-4 border-t">
                              <div className="flex items-center gap-6 text-sm">
                                <div>
                                  <span className="text-gray-500">
                                    Products:
                                  </span>
                                  <span className="ml-1 font-medium">
                                    {bundle.product_count}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-xl text-[#070707]">
                                    ${bundle.price}
                                  </span>
                                  <span className="text-gray-400 line-through text-sm">
                                    ${bundle.total_value}
                                  </span>
                                </div>
                              </div>

                              {bundle.is_subscriber_exclusive &&
                              !isSubscriber ? (
                                <Button
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  className="bg-purple-600 hover:bg-purple-700 text-white cursor-not-allowed"
                                  disabled
                                >
                                  <Lock className="w-4 h-4 mr-2" />
                                  Premium Only
                                </Button>
                              ) : (
                                <Button
                                  onClick={(e) => handleAddToCart(e, bundle)}
                                  className={`${
                                    inCart
                                      ? "bg-green-600 hover:bg-green-700"
                                      : "bg-[#CB0000] hover:bg-[#6900FF]"
                                  } text-white`}
                                >
                                  <ShoppingCart className="w-4 h-4 mr-2" />
                                  {inCart ? "In Cart" : "Add to Cart"}
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              ) : (
                /* No Results */
                <div className="text-center py-20">
                  <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Package className="w-10 h-10 text-gray-400" />
                  </div>
                  <h3 className="font-heading font-bold text-2xl text-[#070707] mb-3">
                    No bundles match your filters
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    Try adjusting your price range or other filters.
                  </p>
                  <Button
                    onClick={clearFilters}
                    className="bg-[#CB0000] hover:bg-[#6900FF] text-white"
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

        {/* Recently Viewed Bundles */}
        <RecentlyViewedSection type="bundles" title="Recently Viewed Bundles" />

        {/* Individual Products CTA */}
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-linear-to-r from-[#070707] to-[#1a1a1a] rounded-2xl p-8 md:p-12">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="font-heading text-2xl md:text-3xl font-bold text-white mb-2">
                  Looking for Individual Products?
                </h3>
                <p className="text-white/70 max-w-lg">
                  Browse our complete collection of standalone digital products.
                </p>
              </div>
              <Link href="/shop">
                <Button
                  size="lg"
                  className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold px-8 group"
                >
                  Browse Products
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Bundle Quick View Modal */}
      <BundleQuickViewModal
        bundle={quickViewBundle}
        isOpen={!!quickViewBundle}
        onClose={() => setQuickViewBundle(null)}
      />

      <Footer />
    </>
  );
}
