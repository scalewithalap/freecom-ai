"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { ProductCard } from "@/components/products/ProductCard";
import { Product } from "@/lib/data/products";
import { siteConfig } from "@/lib/site-config";

interface YouMightAlsoLikeProps {
  currentProductId: string;
  category: string;
  maxItems?: number;
}

/**
 * Transform DB product to frontend Product type
 */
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

export function YouMightAlsoLikeSection({
  currentProductId,
  category,
  maxItems = 3,
}: YouMightAlsoLikeProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch products by category
    fetch(`/api/products?category=${category}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch");
        return res.json();
      })
      .then((data) => {
        const allProducts = (data.products || []).map(dbProductToProduct);
        // Filter out current product and limit results
        const related = allProducts
          .filter((p: Product) => p.id !== currentProductId)
          .slice(0, maxItems);
        setProducts(related);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [currentProductId, category, maxItems]);

  // Don't render if loading or no related products
  if (loading) {
    return (
      <section className="mt-10 bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
        </div>
      </section>
    );
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-us-primary/10 rounded-lg flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-us-primary" />
          </div>
          <div>
            <h2 className="font-heading text-xl md:text-2xl font-bold text-us-headline">
              You Might Also Like
            </h2>
            <p className="text-sm text-gray-500">
              Similar products from {siteConfig.name} you'll love.
            </p>
          </div>
        </div>
        <Link
          href={`/shop?category=${category}`}
          className="text-us-primary font-semibold hover:text-purple-600 transition-colors flex items-center gap-1"
        >
          View All <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
