"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingCart, Star, TrendingUp, Lock, Crown } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Product } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart-store";
import { SaveButton } from "@/components/products/SaveButton";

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
    if (isLocked) return; // Don't add to cart if locked
    addItem(product);
    toast.success(`${product.name} added to cart!`, {
      description: `$${product.price.toFixed(2)}`,
    });
  };

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div
        className={`
        bg-white rounded-2xl border border-gray-100 overflow-hidden
        transition-all duration-300 hover:-translate-y-2 hover:shadow-xl
        ${variant === "featured" ? "h-full" : ""}
      `}
      >
        {/* Image Area */}
        <div className="relative aspect-[4/3] bg-gradient-to-br from-gray-100 to-gray-50 overflow-hidden">
          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-2 z-10">
            {isExclusive && (
              <Badge className="bg-gradient-to-r from-[#6900FF] to-[#9B4DFF] text-white border-0 flex items-center gap-1">
                <Crown className="w-3 h-3 fill-current" />
                Premium Only
              </Badge>
            )}
            {product.bestseller && !isExclusive && (
              <Badge className="bg-[#F5A623] text-white border-0 flex items-center gap-1">
                <Star className="w-3 h-3 fill-current" />
                Bestseller
              </Badge>
            )}
            {discount > 0 && (
              <Badge className="bg-[#CB0000] text-white border-0">
                {discount}% OFF
              </Badge>
            )}
          </div>

          {/* Save Button */}
          <div className="absolute top-3 right-3 z-10">
            <SaveButton productId={product.id} size="sm" />
          </div>

          {/* Quick Add Button (appears on hover) */}
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-300 flex items-center justify-center">
            {isLocked ? (
              <Button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0
                  transition-all duration-300 bg-gray-500 hover:bg-gray-600 text-white font-semibold shadow-lg cursor-not-allowed"
              >
                <Lock className="w-4 h-4 mr-2" />
                Subscribe to Unlock
              </Button>
            ) : (
              <Button
                onClick={handleAddToCart}
                className={`
                  opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0
                  transition-all duration-300 
                  ${
                    inCart
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-[#CB0000] hover:bg-[#6900FF]"
                  } 
                  text-white font-semibold shadow-lg
                `}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {inCart ? "In Cart" : "Add to Cart"}
              </Button>
            )}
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
              <div className="w-24 h-32 bg-gradient-to-br from-gray-200 to-gray-300 rounded-lg shadow-lg transform rotate-3 group-hover:rotate-0 transition-transform duration-300">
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
            <span className="text-xs font-medium text-[#6900FF] uppercase tracking-wide">
              {product.categoryLabel}
            </span>
            <span className="text-gray-300">•</span>
            <span className="text-xs text-gray-500">{product.formatLabel}</span>
          </div>

          {/* Title */}
          <h3 className="font-heading font-bold text-[#070707] text-lg mb-1 group-hover:text-[#CB0000] transition-colors line-clamp-1">
            {product.name}
          </h3>

          {/* Rating */}
          {rating !== null && reviewCount !== null && reviewCount > 0 && (
            <div className="flex items-center gap-1 mb-2">
              <div className="flex items-center">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-3.5 h-3.5 ${
                      star <= Math.round(rating)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-gray-200 fill-gray-200"
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-gray-500 ml-1">
                ({reviewCount})
              </span>
            </div>
          )}

          {/* Description */}
          <p className="text-sm text-gray-600 mb-4 line-clamp-2">
            {product.shortDescription}
          </p>

          {/* Price */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-xl text-[#070707]">
                ${product.price}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-gray-400 line-through">
                  ${product.originalPrice}
                </span>
              )}
            </div>

            {discount > 0 && (
              <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
                <TrendingUp className="w-4 h-4" />
                Save ${product.originalPrice! - product.price}
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
