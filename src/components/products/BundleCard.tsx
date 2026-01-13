"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingCart,
  Package,
  Lock,
  Crown,
  Gift,
  Star,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/store/cart-store";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPrice } from "@/lib/currency";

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
  is_subscriber_exclusive?: boolean;
  bestseller?: boolean;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
}

interface BundleCardProps {
  bundle: Bundle;
  variant?: "default" | "featured";
  isSubscriber?: boolean;
}

export function BundleCard({
  bundle,
  variant = "default",
  isSubscriber = false,
}: BundleCardProps) {
  const { addItem, isInCart } = useCartStore();
  const inCart = isInCart(bundle.id);
  const currency = useCurrency();

  // Check if bundle is exclusive and user is not a subscriber
  const isExclusive = bundle.is_subscriber_exclusive === true;
  const isLocked = isExclusive && !isSubscriber;

  // Rating state - aggregate from all products in bundle
  const [rating, setRating] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState<number | null>(null);

  useEffect(() => {
    if (bundle.products.length === 0) return;
    const productIds = bundle.products.map((p) => p.id).join(",");
    fetch(`/api/reviews?productIds=${productIds}&limit=1`)
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) {
          setRating(data.stats.averageRating);
          setReviewCount(data.stats.totalReviews);
        }
      })
      .catch(() => {});
  }, [bundle.products]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isLocked) {
      toast.error("Only premium members can buy this bundle!");
      window.open("/pricing", "_blank");
      return;
    }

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
      specs: [],
      features: bundle.products.map((p) => p.name),
      whatYouGet: bundle.products.map((p) => p.name),
      faq: [],
      downloadUrl: "",
    });

    toast.success(
      `${bundle.name} (${formatPrice(bundle.price, currency)}) has been added to cart.`
    );
  };

  return (
    <Link href={`/bundles/${bundle.slug}`} className="group block">
      <div
        className={`
        bg-white rounded-2xl border border-gray-100 overflow-hidden
        transition-all duration-300 hover:-translate-y-2 hover:shadow-xl
        ${variant === "featured" ? "h-full" : ""}
      `}
      >
        {/* Image Area */}
        <div className="relative aspect-16/10 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            {isExclusive && (
              <Badge className="bg-linear-to-r from-us-primary to-[#9B4DFF] text-white border-0 flex items-center gap-1 font-semibold">
                <Crown className="w-3 h-3 fill-current" />
                Premium Only
              </Badge>
            )}
            {bundle.bestseller && (
              <Badge className="bg-us-primary text-white border-0 flex items-center gap-1 font-semibold">
                <Flame className="w-3 h-3 fill-current" />
                Bestseller
              </Badge>
            )}
            {bundle.featured && (
              <Badge className="bg-green-500 text-white border-0 flex items-center gap-1 font-semibold">
                <Star className="w-3 h-3 fill-current" />
                Featured
              </Badge>
            )}
          </div>

          {bundle.savings_percent > 0 && (
            <Badge className="absolute top-3 right-3 z-10 bg-us-primary text-white backdrop-blur-sm border-0 text-xs font-semibold">
              {bundle.savings_percent}% OFF
            </Badge>
          )}

          {/* Bundle Image */}
          <div className="absolute inset-0 flex items-center justify-center">
            {bundle.image_url ? (
              <Image
                src={bundle.image_url}
                alt={bundle.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <Package className="w-16 h-16 text-gray-300" />
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Title */}
          <h3 className="font-heading font-bold text-us-headline text-[22px] group-hover:text-us-primary transition-colors line-clamp-1">
            {bundle.name}
          </h3>

          {/* Description */}
          <p className="text-md text-us-body mt-0.5 mb-2.5 line-clamp-2">
            {bundle.short_description || bundle.description}
          </p>

          {/* Rating */}
          {rating !== null && reviewCount !== null && reviewCount > 0 && (
            <div className="flex items-center gap-1.5 mb-2.5">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(rating)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-yellow-400"
                    }`}
                  />
                ))}
              </div>
              <span className="font-semibold text-gray-700">
                {rating.toFixed(1)}
              </span>
              <span className="text-gray-500">({reviewCount} reviews)</span>
            </div>
          )}

          {/* Products Preview */}
          <div className="flex items-center gap-2 mb-4">
            <div className="flex -space-x-2">
              {bundle.products.slice(0, 3).map((product, idx) => (
                <div
                  key={product.id}
                  className="w-7 h-7 rounded-full border-2 border-white bg-gray-100 overflow-hidden"
                  style={{ zIndex: 3 - idx }}
                >
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      width={30}
                      height={30}
                      className="object-cover w-full h-full"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="w-3 h-3 text-gray-400" />
                    </div>
                  )}
                </div>
              ))}
              {bundle.products.length > 3 && (
                <div className="w-7 h-7 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600">
                  +{bundle.products.length - 3}
                </div>
              )}
            </div>
            <span className="text-sm text-us-body">
              Included {bundle.product_count} products.
            </span>
          </div>

          {/* Price */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-xl text-us-headline">
                {formatPrice(bundle.price, currency)}
              </span>
              {bundle.total_value > bundle.price && (
                <span className="text-sm text-gray-400 line-through">
                  {formatPrice(bundle.total_value, currency)}
                </span>
              )}
            </div>

            {bundle.savings > 0 && (
              <Badge className="bg-green-100 text-green-700 border-0">
                <Gift className="w-3 h-3 mr-1" />
                Save {formatPrice(bundle.savings, currency)}
              </Badge>
            )}
          </div>

          {/* Add to Cart Button - Always Visible */}
          <div className="mt-4">
            {isLocked ? (
              <Button
                onClick={handleAddToCart}
                className="w-full bg-gray-500 hover:bg-gray-600 text-white font-semibold"
              >
                <Lock className="w-4 h-4" />
                Subscribe to Unlock
              </Button>
            ) : (
              <Button
                onClick={handleAddToCart}
                className={`w-full ${
                  inCart
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-us-primary hover:bg-us-secondary"
                } text-white font-semibold transition-colors`}
              >
                <ShoppingCart className="w-4 h-4" />
                {inCart ? "Already in Cart" : "Add to Cart"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
