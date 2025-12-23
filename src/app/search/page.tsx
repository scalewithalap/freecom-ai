"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Search,
  Loader2,
  Package,
  Filter,
  X,
  SlidersHorizontal,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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

function SearchContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const query = searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const format = searchParams.get("format") || "";

  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState(query);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(category);
  const [selectedFormat, setSelectedFormat] = useState(format);

  const categories = [
    { value: "", label: "All Categories" },
    { value: "wealth-business", label: "Wealth & Business" },
    { value: "productivity", label: "Productivity" },
    { value: "health-fitness", label: "Health & Fitness" },
    { value: "relationships", label: "Relationships" },
    { value: "mindset", label: "Mindset" },
  ];

  const formats = [
    { value: "", label: "All Formats" },
    { value: "ebook", label: "E-Book" },
    { value: "template", label: "Template" },
    { value: "video-course", label: "Video Course" },
    { value: "notion", label: "Notion" },
  ];

  useEffect(() => {
    async function performSearch() {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query) params.set("q", query);
        if (selectedCategory) params.set("category", selectedCategory);
        if (selectedFormat) params.set("format", selectedFormat);
        params.set("limit", "50");

        const res = await fetch(`/api/search?${params.toString()}`);
        const data = await res.json();

        setProducts(data.products || []);
        setBundles(data.bundles || []);
      } catch (error) {
        console.error("Search error:", error);
      } finally {
        setLoading(false);
      }
    }

    performSearch();
  }, [query, selectedCategory, selectedFormat]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchInput) params.set("q", searchInput);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedFormat) params.set("format", selectedFormat);
    router.push(`/search?${params.toString()}`);
  };

  const applyFilters = () => {
    const params = new URLSearchParams();
    if (searchInput) params.set("q", searchInput);
    if (selectedCategory) params.set("category", selectedCategory);
    if (selectedFormat) params.set("format", selectedFormat);
    router.push(`/search?${params.toString()}`);
    setShowFilters(false);
  };

  const clearFilters = () => {
    setSelectedCategory("");
    setSelectedFormat("");
    router.push(`/search?q=${searchInput}`);
    setShowFilters(false);
  };

  const totalResults = products.length + bundles.length;

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen bg-gray-50">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Search Header */}
          <div className="mb-8">
            <form onSubmit={handleSearch} className="flex gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search products and bundles..."
                  className="pl-12 py-6 text-lg rounded-full border-gray-200"
                />
              </div>
              <Button
                type="submit"
                className="px-8 rounded-full bg-[#CB0000] hover:bg-[#6900FF]"
              >
                Search
              </Button>
            </form>
          </div>

          {/* Results Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              {query ? (
                <h1 className="font-heading text-2xl font-bold text-[#070707]">
                  {loading
                    ? "Searching..."
                    : `${totalResults} results for "${query}"`}
                </h1>
              ) : (
                <h1 className="font-heading text-2xl font-bold text-[#070707]">
                  All Products
                </h1>
              )}
            </div>
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
              {(selectedCategory || selectedFormat) && (
                <span className="bg-[#CB0000] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {(selectedCategory ? 1 : 0) + (selectedFormat ? 1 : 0)}
                </span>
              )}
            </Button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="bg-white rounded-xl p-6 mb-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-bold">Filters</h3>
                <button
                  onClick={() => setShowFilters(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Category
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#CB0000] focus:border-transparent"
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Format
                  </label>
                  <select
                    value={selectedFormat}
                    onChange={(e) => setSelectedFormat(e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#CB0000] focus:border-transparent"
                  >
                    {formats.map((fmt) => (
                      <option key={fmt.value} value={fmt.value}>
                        {fmt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <Button
                  onClick={applyFilters}
                  className="bg-[#CB0000] hover:bg-[#6900FF]"
                >
                  Apply Filters
                </Button>
                <Button variant="outline" onClick={clearFilters}>
                  Clear All
                </Button>
              </div>
            </div>
          )}

          {/* Loading State */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-10 h-10 text-[#CB0000] animate-spin" />
            </div>
          ) : totalResults === 0 ? (
            /* Empty State */
            <div className="text-center py-20">
              <Package className="w-20 h-20 mx-auto text-gray-300 mb-4" />
              <h2 className="font-heading text-xl font-bold text-[#070707] mb-2">
                No results found
              </h2>
              <p className="text-gray-600 mb-6">
                Try adjusting your search or filters to find what you&apos;re
                looking for.
              </p>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF]">
                  Browse All Products
                </Button>
              </Link>
            </div>
          ) : (
            <>
              {/* Bundles Section */}
              {bundles.length > 0 && (
                <div className="mb-10">
                  <h2 className="font-heading text-lg font-bold text-[#070707] mb-4 flex items-center gap-2">
                    <span className="w-1 h-6 bg-purple-500 rounded-full"></span>
                    Bundles ({bundles.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {bundles.map((bundle) => (
                      <Link
                        key={bundle.id}
                        href={`/bundles/${bundle.slug}`}
                        className="group bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all"
                      >
                        <div className="relative aspect-video bg-gray-100">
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
                        <div className="p-4">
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
              {products.length > 0 && (
                <div>
                  <h2 className="font-heading text-lg font-bold text-[#070707] mb-4 flex items-center gap-2">
                    <span className="w-1 h-6 bg-[#CB0000] rounded-full"></span>
                    Products ({products.length})
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {products.map((product) => (
                      <Link
                        key={product.id}
                        href={`/product/${product.slug}`}
                        className="group bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg hover:-translate-y-1 transition-all"
                      >
                        <div className="relative aspect-4/3 bg-gray-100">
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
                            <span className="absolute top-3 left-3 bg-amber-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                              Featured
                            </span>
                          )}
                        </div>
                        <div className="p-4">
                          <div className="flex items-center gap-2 mb-2">
                            {product.category_label && (
                              <span className="text-xs text-[#6900FF] font-medium">
                                {product.category_label}
                              </span>
                            )}
                            {product.format_label && (
                              <span className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600">
                                {product.format_label}
                              </span>
                            )}
                          </div>
                          <h3 className="font-heading font-bold text-[#070707] group-hover:text-[#CB0000] transition-colors line-clamp-2">
                            {product.name}
                          </h3>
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
                </div>
              )}
            </>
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
