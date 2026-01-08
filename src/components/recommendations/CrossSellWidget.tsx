"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, Plus, Check, Crown, Lock } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useSubscriptionOptional } from "@/lib/subscription/subscription-context";

interface Product {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  original_price?: number;
  image_url?: string;
  category_label?: string;
  format_label?: string;
  is_subscriber_exclusive?: boolean;
}

interface CrossSellWidgetProps {
  cartIds: string[];
  title?: string;
  compact?: boolean;
  suppressDrawer?: boolean;
}

export function CrossSellWidget({
  cartIds,
  title = "You Might Also Like",
  compact = false,
  suppressDrawer = false,
}: CrossSellWidgetProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem, isInCart } = useCartStore();
  const subscription = useSubscriptionOptional();
  const isSubscriber = subscription?.isSubscriber ?? false;

  useEffect(() => {
    async function fetchProducts() {
      if (cartIds.length === 0) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/recommendations?type=crossSell&cartIds=${cartIds.join(",")}&limit=5`
        );
        const data = await res.json();

        // If no cross-sell products, try popular products
        if (!data.products || data.products.length === 0) {
          const popularRes = await fetch(
            `/api/recommendations?type=popular&limit=5`
          );
          const popularData = await popularRes.json();
          // Filter out products already in cart
          const filtered = (popularData.products || []).filter(
            (p: Product) => !cartIds.includes(p.id)
          );
          // Sort: exclusive products first
          const sorted = filtered.sort((a: Product, b: Product) => {
            if (a.is_subscriber_exclusive && !b.is_subscriber_exclusive)
              return -1;
            if (!a.is_subscriber_exclusive && b.is_subscriber_exclusive)
              return 1;
            return 0;
          });
          setProducts(sorted);
        } else {
          // Sort: exclusive products first
          const sorted = data.products.sort((a: Product, b: Product) => {
            if (a.is_subscriber_exclusive && !b.is_subscriber_exclusive)
              return -1;
            if (!a.is_subscriber_exclusive && b.is_subscriber_exclusive)
              return 1;
            return 0;
          });
          setProducts(sorted);
        }
      } catch (error) {
        console.error("Error fetching cross-sell products:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [cartIds]);

  const handleAddToCart = (product: Product) => {
    // Don't allow adding exclusive products if not subscribed
    if (product.is_subscriber_exclusive && !isSubscriber) {
      return;
    }

    addItem(
      {
        id: product.id,
        slug: product.slug,
        name: product.name,
        description: "",
        shortDescription: product.short_description || "",
        price: product.price,
        originalPrice: product.original_price,
        paddlePriceId: "",
        category: "business",
        categoryLabel: product.category_label || "",
        format: "ebook",
        formatLabel: product.format_label || "",
        image: product.image_url || "",
        featured: false,
        bestseller: false,
        specs: [],
        features: [],
        whatYouGet: [],
        faq: [],
        downloadUrl: "",
      },
      suppressDrawer
    );
    toast.success(`${product.name} added to cart!`);
  };

  if (loading || products.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div className="bg-gray-50 rounded-xl p-4 mt-4">
        <h3 className="font-heading font-bold text-sm text-zh-headline mb-3">
          {title}
        </h3>
        <div className="space-y-3">
          {products.slice(0, 2).map((product) => {
            const inCart = isInCart(product.id);
            const isExclusive = product.is_subscriber_exclusive;
            const isLocked = isExclusive && !isSubscriber;

            return (
              <div key={product.id} className="flex items-center gap-3">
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
                  {isExclusive && (
                    <div className="absolute top-0 right-0 p-0.5">
                      <Crown className="w-3 h-3 text-purple-500" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/product/${product.slug}`}>
                    <p className="text-sm font-medium text-zh-headline truncate hover:text-zh-primary">
                      {product.name}
                    </p>
                  </Link>
                  <p className="text-sm font-bold text-zh-primary">
                    ${product.price}
                  </p>
                </div>
                {isLocked ? (
                  <Link href="/pricing">
                    <button className="p-2 rounded-lg bg-purple-100 text-purple-600 hover:bg-purple-200 transition-colors">
                      <Lock className="w-4 h-4" />
                    </button>
                  </Link>
                ) : (
                  <button
                    onClick={() => handleAddToCart(product)}
                    disabled={inCart}
                    className={`p-2 rounded-lg transition-colors ${
                      inCart
                        ? "bg-green-100 text-green-600"
                        : "bg-zh-primary text-white hover:bg-purple-600"
                    }`}
                  >
                    {inCart ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <h3 className="font-heading font-bold text-lg text-zh-headline mb-4">
        {title}
      </h3>
      <div className="space-y-4">
        {products.map((product) => {
          const inCart = isInCart(product.id);
          const isExclusive = product.is_subscriber_exclusive;
          const isLocked = isExclusive && !isSubscriber;

          return (
            <div
              key={product.id}
              className={`flex items-center gap-4 p-3 rounded-lg border transition-colors ${
                isExclusive
                  ? "border-purple-200 bg-purple-50/50 hover:border-purple-300"
                  : "border-gray-100 hover:border-gray-200"
              }`}
            >
              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Package className="w-6 h-6 text-gray-300" />
                  </div>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Link href={`/product/${product.slug}`}>
                    <h3 className="font-heading font-bold text-zh-headline hover:text-zh-primary transition-colors line-clamp-1">
                      {product.name}
                    </h3>
                  </Link>
                  {isExclusive && (
                    <Badge className="bg-purple-100 text-purple-700 border-0 text-xs shrink-0">
                      <Crown className="w-3 h-3 mr-1" />
                      Premium
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-gray-500 line-clamp-1">
                  {product.short_description}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-bold text-zh-primary">
                    ${product.price}
                  </span>
                  {product.original_price &&
                    product.original_price > product.price && (
                      <span className="text-xs text-gray-400 line-through">
                        ${product.original_price}
                      </span>
                    )}
                </div>
              </div>
              {isLocked ? (
                <Link href="/pricing">
                  <Button
                    size="sm"
                    className="shrink-0 bg-purple-600 hover:bg-purple-700"
                  >
                    <Lock className="w-4 h-4" />
                    Premium Only
                  </Button>
                </Link>
              ) : (
                <Button
                  onClick={() => handleAddToCart(product)}
                  size="sm"
                  className={`shrink-0 ${
                    inCart
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-zh-primary hover:bg-purple-600"
                  }`}
                >
                  {inCart ? (
                    <>
                      <Check className="w-4 h-4" />
                      Added to Cart
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Add to Cart
                    </>
                  )}
                </Button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
