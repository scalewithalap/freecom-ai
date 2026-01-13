"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import { Heart, Package, Loader2, ShoppingBag } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccountNav } from "@/components/account/AccountNav";
import { ProductCard } from "@/components/products/ProductCard";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { Product } from "@/lib/data/products";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface SavedBundle {
  id: string;
  slug: string;
  name: string;
  description?: string;
  short_description?: string;
  price: number;
  image_url?: string;
  products: { id: string; name: string }[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
}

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
    specs: [],
    features: [],
    whatYouGet: [],
    faq: [],
    downloadUrl: String(p.download_url || ""),
  };
}

export default function SavedPage() {
  const { savedItems, syncWithServer, removeItem } = useWishlistStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<SavedBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasSynced, setHasSynced] = useState(false);
  const { isSignedIn, isLoaded } = useUser();

  useEffect(() => {
    if (isSignedIn && !hasSynced) {
      syncWithServer();
      setHasSynced(true);
    }
  }, [isSignedIn, syncWithServer, hasSynced]);

  useEffect(() => {
    let isCancelled = false;

    async function fetchSavedItems() {
      if (savedItems.length === 0) {
        if (!isCancelled) {
          setProducts([]);
          setBundles([]);
          setLoading(false);
        }
        return;
      }

      let allBundles: SavedBundle[] = [];
      try {
        const bundlesRes = await fetch("/api/bundles");
        if (bundlesRes.ok) {
          const bundlesData = await bundlesRes.json();
          allBundles = bundlesData.bundles || [];
        }
      } catch {
        // Continue without bundles
      }

      const bundleMap = new Map<string, SavedBundle>();
      allBundles.forEach((b) => bundleMap.set(b.id, b));

      const savedBundles: SavedBundle[] = [];
      const productIdsToFetch: string[] = [];

      savedItems.forEach((itemId) => {
        const bundle = bundleMap.get(itemId);
        if (bundle) {
          savedBundles.push(bundle);
        } else {
          productIdsToFetch.push(itemId);
        }
      });

      const productResults = await Promise.all(
        productIdsToFetch.map(async (productId) => {
          try {
            const res = await fetch(`/api/products/${productId}`);
            if (res.ok) {
              const data = await res.json();
              return dbProductToProduct(data.product);
            }
          } catch {
            // Skip failed fetches
          }
          return null;
        })
      );

      if (!isCancelled) {
        setProducts(productResults.filter((p): p is Product => p !== null));
        setBundles(savedBundles);
        setLoading(false);
      }
    }

    fetchSavedItems();

    return () => {
      isCancelled = true;
    };
  }, [savedItems]);

  const totalSavedCount = products.length + bundles.length;

  if (!isLoaded || loading) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="hidden lg:block w-64 shrink-0">
                <div className="glass-content-card p-4 h-96 animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="glass-content-card p-12 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-us-primary animate-spin" />
                </div>
              </div>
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
      <main className="pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Page Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-heading text-3xl font-bold text-us-headline">
              Saved Items
            </h1>
            <p className="text-gray-600 mt-1">
              Products and bundles you&apos;ve saved for later.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-content-card p-6"
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-heading font-bold text-xl text-us-headline">
                    Saved Items
                  </h2>
                  {totalSavedCount > 0 && (
                    <Badge className="bg-pink-100 text-pink-700 border-0 font-semibold px-3 py-1">
                      <Heart className="w-3 h-3 mr-1 fill-pink-700" />
                      {totalSavedCount} saved
                    </Badge>
                  )}
                </div>

                {totalSavedCount === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-linear-to-br from-pink-100 to-pink-50 flex items-center justify-center mx-auto mb-4">
                      <Heart className="w-8 h-8 text-pink-300" />
                    </div>
                    <h3 className="font-heading font-bold text-xl text-us-headline mb-2">
                      No Saved Items
                    </h3>
                    <p className="text-gray-500 mb-6">
                      Products and bundles you save will appear here for easy
                      access.
                    </p>
                    <Link href="/shop">
                      <Button className="bg-us-primary hover:bg-purple-600 text-white font-bold rounded-full px-6">
                        Browse Products
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Bundles Section */}
                    {bundles.length > 0 && (
                      <div>
                        <h3 className="font-heading font-semibold text-lg text-us-headline mb-4 flex items-center gap-2">
                          <Package className="w-5 h-5 text-purple-600" />
                          Saved Bundles ({bundles.length})
                        </h3>
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                          {bundles.map((bundle) => (
                            <div
                              key={bundle.id}
                              className="relative bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-purple-600/30 transition-all group"
                            >
                              <button
                                onClick={() => removeItem(bundle.id)}
                                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm border border-gray-200 flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors"
                              >
                                <Heart className="w-4 h-4 text-us-primary fill-us-primary" />
                              </button>

                              <div className="absolute top-3 left-3 z-10">
                                <Badge className="bg-purple-600 text-white border-0 font-semibold text-xs">
                                  Bundle
                                </Badge>
                              </div>

                              <Link href={`/bundles/${bundle.slug}`}>
                                <div className="relative aspect-4/3 bg-gray-100">
                                  {bundle.image_url ? (
                                    <Image
                                      src={bundle.image_url}
                                      alt={bundle.name}
                                      fill
                                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                  ) : (
                                    <div className="flex items-center justify-center h-full">
                                      <Package className="w-12 h-12 text-gray-300" />
                                    </div>
                                  )}
                                  {bundle.savings_percent > 0 && (
                                    <div className="absolute bottom-2 right-2 bg-green-600 text-white text-xs font-bold px-2 py-1 rounded">
                                      Save {bundle.savings_percent}%
                                    </div>
                                  )}
                                </div>
                              </Link>

                              <div className="p-4">
                                <Link href={`/bundles/${bundle.slug}`}>
                                  <h4 className="font-heading font-bold text-us-headline group-hover:text-purple-600 transition-colors line-clamp-2 mb-2">
                                    {bundle.name}
                                  </h4>
                                </Link>
                                <p className="text-sm text-gray-500 mb-3">
                                  {bundle.product_count} products included
                                </p>
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <span className="font-heading font-bold text-lg text-us-primary">
                                      ${bundle.price}
                                    </span>
                                    <span className="text-sm text-gray-400 line-through">
                                      ${bundle.total_value}
                                    </span>
                                  </div>
                                  <Link href={`/bundles/${bundle.slug}`}>
                                    <Button
                                      size="sm"
                                      className="bg-us-primary hover:bg-purple-600 text-white font-semibold"
                                    >
                                      View Bundle
                                    </Button>
                                  </Link>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Products Section */}
                    {products.length > 0 && (
                      <div>
                        {bundles.length > 0 && (
                          <h3 className="font-heading font-semibold text-lg text-us-headline mb-4 flex items-center gap-2">
                            <ShoppingBag className="w-5 h-5 text-us-primary" />
                            Saved Products ({products.length})
                          </h3>
                        )}
                        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                          {products.map((product) => (
                            <ProductCard key={product.id} product={product} />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
