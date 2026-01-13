"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingCart,
  Star,
  TrendingUp,
  Lock,
  Crown,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Product } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart-store";
import { SaveButton } from "@/components/products/SaveButton";
import { formatPrice } from "@/lib/currency";
import { useCurrency } from "@/components/providers/CurrencyProvider";

interface ProductCardProps {
  product: Product;
  variant?: "default" | "featured";
  rating?: number;
  reviewCount?: number;
  isSubscriber?: boolean; // Whether current user is a subscriber
}

export function ProductCard({
  product,
  variant = "default",
  rating: initialRating,
  reviewCount: initialReviewCount,
  isSubscriber = false,
}: ProductCardProps) {
  const { addItem, isInCart } = useCartStore();
  const currency = useCurrency();
  const inCart = isInCart(product.id);
  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;

  // Check if product is exclusive and user is not a subscriber
  const isExclusive = product.isSubscriberExclusive === true;
  const isLocked = isExclusive && !isSubscriber;

  const [rating, setRating] = useState<number | null>(initialRating ?? null);
  const [reviewCount, setReviewCount] = useState<number | null>(
    initialReviewCount ?? null
  );

  // Fetch rating for this product
  useEffect(() => {
    if (initialRating !== undefined) return; // Already have rating
    fetch(`/api/reviews?productId=${product.id}&limit=1`)
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) {
          setRating(data.stats.averageRating);
          setReviewCount(data.stats.totalReviews);
        }
      })
      .catch(() => {});
  }, [product.id, initialRating]);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isLocked) {
      toast.error("Only premium members can buy this product!");
      window.open("/pricing", "_blank");
      return;
    }
    addItem(product);
    toast.success(
      `${product.name} (${formatPrice(product.price, currency)}) has been added to cart.`
    );
  };

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div
        className={`
        bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden
        transition-all duration-300 hover:-translate-y-2 hover:shadow-xl
        ${variant === "featured" ? "h-full" : ""}
      `}
      >
        {/* Image Area */}
        <div className="relative aspect-4/3 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            {isExclusive && (
              <Badge className="bg-linear-to-r from-us-primary to-[#9B4DFF] text-white border-0 flex items-center gap-1">
                <Crown className="w-3 h-3 fill-current" />
                Premium Only
              </Badge>
            )}
            {product.bestseller && (
              <Badge className="bg-us-accent text-white border-0 flex items-center gap-1">
                <Flame className="w-3 h-3 fill-current" />
                Bestseller
              </Badge>
            )}
            {product.featured && (
              <Badge className="bg-us-accent text-white border-0 flex items-center gap-1">
                <Star className="w-3 h-3 fill-current" />
                Featured
              </Badge>
            )}
            {discount > 0 && (
              <Badge className="bg-us-primary text-white border-0">
                {discount}% OFF
              </Badge>
            )}
          </div>

          {/* Save Button */}
          <div className="absolute top-3 right-3 z-10">
            <SaveButton productId={product.id} size="sm" />
          </div>

          {/* Product Image */}
          <div className="absolute inset-0 flex items-center justify-center">
            {product.image && product.image !== "/products/default.png" ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-24 h-32 bg-linear-to-br from-gray-200 to-gray-300 rounded-lg shadow-lg transform rotate-3 group-hover:rotate-0 transition-transform duration-300">
                <div className="p-3">
                  <div className="h-2 bg-gray-400 rounded mb-2 w-3/4" />
                  <div className="h-2 bg-gray-400 rounded mb-2" />
                  <div className="h-2 bg-gray-400 rounded w-1/2" />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          {/* Category */}
          <div className="flex items-center gap-2 mb-2">
            <span className="text-xs font-medium text-purple-600 uppercase tracking-wide">
              {product.categoryLabel}
            </span>
            <span className="text-gray-300">•</span>
            <span className="text-xs text-gray-500">{product.formatLabel}</span>
          </div>

          {/* Title */}
          <h3 className="font-heading font-bold text-us-headline text-[22px] group-hover:text-us-primary transition-colors line-clamp-1">
            {product.name}
          </h3>

          {/* Description */}
          <p className="text-md text-us-body mt-0.5 mb-2.5 line-clamp-2">
            {product.shortDescription}
          </p>

          {/* Rating */}
          {rating !== null && (
            <div className="flex items-center gap-1.5 mb-2.5">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(rating)
                        ? "text-yellow-500 fill-yellow-400"
                        : "text-yellow-500"
                    }`}
                  />
                ))}
              </div>
              {rating > 0 && (
                <Badge className="bg-us-primary text-white border-0 flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" />
                  {rating.toFixed(0)}
                </Badge>
              )}
              <span className="text-gray-500 text-sm">
                ({reviewCount == 0 ? "No reviews" : `${reviewCount} reviews`})
              </span>
            </div>
          )}

          {/* Price */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-2xl text-us-primary">
                {formatPrice(product.price, currency)}
              </span>
              {product.originalPrice && (
                <span className="text-md text-gray-500 line-through">
                  {formatPrice(product.originalPrice, currency)}
                </span>
              )}
            </div>

            {discount > 0 && (
              <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
                <TrendingUp className="w-4 h-4" />
                Save{" "}
                {formatPrice(product.originalPrice! - product.price, currency)}
              </div>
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
