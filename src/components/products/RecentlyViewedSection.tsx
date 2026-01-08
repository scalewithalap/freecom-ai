"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import { Clock, ArrowRight, Loader2 } from "lucide-react";
import {
  useRecentlyViewedStore,
  RecentlyViewedItem,
} from "@/lib/store/recently-viewed-store";
import { ProductCard } from "@/components/products/ProductCard";
import { BundleCard } from "@/components/products/BundleCard";
import { Product } from "@/lib/data/products";

interface RecentlyViewedSectionProps {
  type?: "all" | "products" | "bundles";
  title?: string;
  maxItems?: number;
}

// Bundle type matching BundleCard expectations
interface BundleProduct {
  id: string;
  name: string;
  image_url: string | null;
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
  bestseller?: boolean;
  is_subscriber_exclusive?: boolean;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
}

/**
 * Transform API product to Product type for ProductCard
 */
function transformProduct(p: Record<string, unknown>): Product {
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
    categoryLabel: String(p.category_label || p.category || ""),
    format: p.format as Product["format"],
    formatLabel: String(p.format_label || p.format || ""),
    image: String(p.image_url || "/products/default.png"),
    featured: Boolean(p.featured),
    bestseller: Boolean(p.bestseller),
    isSubscriberExclusive: Boolean(p.is_subscriber_exclusive),
    specs: Array.isArray(p.specs) ? (p.specs as Product["specs"]) : [],
    features: Array.isArray(p.features) ? p.features.map(String) : [],
    whatYouGet: Array.isArray(p.what_you_get) ? p.what_you_get.map(String) : [],
    faq: Array.isArray(p.faq) ? (p.faq as Product["faq"]) : [],
    downloadUrl: String(p.download_url || ""),
  };
}

/**
 * Transform API bundle to BundleCard-compatible format
 */
function transformBundle(b: Record<string, unknown>): Bundle {
  const products = Array.isArray(b.products)
    ? (b.products as Record<string, unknown>[]).map((p) => ({
        id: String(p.id),
        name: String(p.name),
        image_url: p.image_url ? String(p.image_url) : null,
      }))
    : [];

  return {
    id: String(b.id),
    slug: String(b.slug),
    name: String(b.name),
    description: String(b.description || ""),
    short_description: String(b.short_description || ""),
    price: Number(b.price),
    image_url: b.image_url ? String(b.image_url) : null,
    paddle_price_id: b.paddle_price_id ? String(b.paddle_price_id) : null,
    featured: Boolean(b.featured),
    bestseller: Boolean(b.bestseller),
    is_subscriber_exclusive: Boolean(b.is_subscriber_exclusive),
    products,
    product_count: Number(b.product_count) || products.length,
    total_value: Number(b.total_value) || Number(b.price),
    savings: Number(b.savings) || 0,
    savings_percent: Number(b.savings_percent) || 0,
  };
}

export function RecentlyViewedSection({
  type = "all",
  title = "Recently Viewed",
  maxItems = 6,
}: RecentlyViewedSectionProps) {
  const storeItems = useRecentlyViewedStore((state) => state.items);
  const [products, setProducts] = useState<Map<string, Product>>(new Map());
  const [bundles, setBundles] = useState<Map<string, Bundle>>(new Map());
  const [loading, setLoading] = useState(false);

  // Compute filtered items using useMemo
  const items = useMemo(() => {
    let filteredItems: RecentlyViewedItem[] = storeItems;
    if (type === "products") {
      filteredItems = storeItems.filter((item) => item.type === "product");
    } else if (type === "bundles") {
      filteredItems = storeItems.filter((item) => item.type === "bundle");
    }
    return filteredItems.slice(0, maxItems);
  }, [storeItems, type, maxItems]);

  // Get product and bundle IDs that need fetching
  const productIds = useMemo(
    () =>
      items.filter((item) => item.type === "product").map((item) => item.id),
    [items]
  );
  const bundleIds = useMemo(
    () => items.filter((item) => item.type === "bundle").map((item) => item.id),
    [items]
  );

  // Fetch full data for products and bundles
  useEffect(() => {
    if (items.length === 0) return;

    const missingProducts = productIds.filter((id) => !products.has(id));
    const missingBundles = bundleIds.filter((id) => !bundles.has(id));

    if (missingProducts.length === 0 && missingBundles.length === 0) return;

    setLoading(true);

    const fetchPromises: Promise<void>[] = [];

    // Fetch products if needed
    if (missingProducts.length > 0) {
      fetchPromises.push(
        fetch("/api/products")
          .then((res) => res.json())
          .then((data) => {
            const allProducts = (data.products || []).map(transformProduct);
            const productMap = new Map(products);
            allProducts.forEach((p: Product) => {
              if (productIds.includes(p.id)) {
                productMap.set(p.id, p);
              }
            });
            setProducts(productMap);
          })
          .catch(() => {})
      );
    }

    // Fetch bundles if needed
    if (missingBundles.length > 0) {
      fetchPromises.push(
        fetch("/api/bundles")
          .then((res) => res.json())
          .then((data) => {
            const allBundles = (data.bundles || []).map(transformBundle);
            const bundleMap = new Map(bundles);
            allBundles.forEach((b: Bundle) => {
              if (bundleIds.includes(b.id)) {
                bundleMap.set(b.id, b);
              }
            });
            setBundles(bundleMap);
          })
          .catch(() => {})
      );
    }

    Promise.all(fetchPromises).finally(() => setLoading(false));
  }, [productIds.join(","), bundleIds.join(",")]);

  // Don't render anything if no items
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="mt-10 bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-purple-600/10 rounded-lg flex items-center justify-center">
            <Clock className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h2 className="font-heading text-xl md:text-2xl font-bold text-zh-headline">
              {title}
            </h2>
            <p className="text-sm text-gray-500">
              {type === "products"
                ? "Products you've browsed recently"
                : type === "bundles"
                  ? "Bundles you've browsed recently"
                  : `${items.length} ${items.length === 1 ? "item" : "items"} viewed`}
            </p>
          </div>
        </div>
        {type === "products" && (
          <Link
            href="/shop"
            className="text-zh-primary font-semibold hover:text-purple-600 transition-colors flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        )}
        {type === "bundles" && (
          <Link
            href="/bundles"
            className="text-zh-primary font-semibold hover:text-purple-600 transition-colors flex items-center gap-1"
          >
            View All <ArrowRight className="w-4 h-4" />
          </Link>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-purple-600 animate-spin" />
        </div>
      )}

      {/* Cards Grid - Using Canonical Components */}
      {!loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <div key={item.id}>
              {item.type === "bundle" ? (
                bundles.has(item.id) ? (
                  <BundleCard bundle={bundles.get(item.id)!} />
                ) : null
              ) : products.has(item.id) ? (
                <ProductCard product={products.get(item.id)!} />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
