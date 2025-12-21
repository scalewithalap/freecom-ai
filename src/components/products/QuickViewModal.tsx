"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ShoppingCart,
  Star,
  ExternalLink,
  Package,
  Check,
  Plus,
} from "lucide-react";
import { Product } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart-store";

interface QuickViewModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
}

export function QuickViewModal({
  product,
  isOpen,
  onClose,
}: QuickViewModalProps) {
  const { addItem, isInCart } = useCartStore();
  const [rating, setRating] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState<number>(0);

  const inCart = product ? isInCart(product.id) : false;
  const discount =
    product && product.originalPrice
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0;

  // Fetch ratings
  useEffect(() => {
    if (!product || !isOpen) return;
    fetch(`/api/reviews?productId=${product.id}&limit=1`)
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) {
          setRating(data.stats.averageRating);
          setReviewCount(data.stats.totalReviews);
        }
      })
      .catch(() => {});
  }, [product, isOpen]);

  if (!product) return null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    addItem(product);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Image Section */}
          <div className="relative aspect-square bg-gradient-to-br from-gray-100 to-gray-50">
            {/* Badges */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
              {product.featured && (
                <Badge className="bg-[#F5A623] text-white border-0">
                  <Star className="w-3 h-3 mr-1 fill-current" />
                  Featured
                </Badge>
              )}
              {discount > 0 && (
                <Badge className="bg-[#CB0000] text-white border-0">
                  -{discount}% OFF
                </Badge>
              )}
            </div>

            {/* Image */}
            {product.image && product.image !== "/products/default.png" ? (
              <Image
                src={product.image}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <Package className="w-20 h-20 text-gray-300" />
              </div>
            )}
          </div>

          {/* Content Section */}
          <div className="p-6 flex flex-col">
            <DialogHeader className="text-left mb-4">
              {/* Category */}
              <div className="flex items-center gap-2 mb-2">
                <Badge
                  variant="outline"
                  className="text-[#6900FF] border-[#6900FF]/30"
                >
                  {product.categoryLabel}
                </Badge>
                <Badge variant="outline" className="text-gray-600">
                  {product.formatLabel}
                </Badge>
              </div>

              <DialogTitle className="font-heading text-xl md:text-2xl font-bold text-[#070707] leading-tight">
                {product.name}
              </DialogTitle>
            </DialogHeader>

            {/* Rating */}
            {rating !== null && reviewCount > 0 && (
              <div className="flex items-center gap-2 mb-3">
                <div className="flex">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(rating)
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-gray-200 fill-gray-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-gray-500">
                  {rating.toFixed(1)} ({reviewCount} reviews)
                </span>
              </div>
            )}

            {/* Description */}
            <p className="text-gray-600 text-sm mb-4 line-clamp-3">
              {product.shortDescription}
            </p>

            {/* Features */}
            {product.features.length > 0 && (
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Key Features:
                </h4>
                <ul className="space-y-1">
                  {product.features.slice(0, 4).map((feature, index) => (
                    <li
                      key={index}
                      className="flex items-center gap-2 text-sm text-gray-600"
                    >
                      <Check className="w-4 h-4 text-green-500 shrink-0" />
                      <span className="line-clamp-1">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Spacer to push price and buttons to bottom */}
            <div className="flex-1" />

            {/* Price */}
            <div className="flex items-center gap-3 mb-4">
              <span className="font-heading text-3xl font-bold text-[#CB0000]">
                ${product.price}
              </span>
              {product.originalPrice && (
                <span className="text-xl text-gray-400 line-through">
                  ${product.originalPrice}
                </span>
              )}
              {discount > 0 && (
                <Badge className="bg-green-100 text-green-700 border-0">
                  Save ${(product.originalPrice! - product.price).toFixed(0)}
                </Badge>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              <Button
                onClick={handleAddToCart}
                className={`flex-1 py-3 font-bold ${
                  inCart
                    ? "bg-green-600 hover:bg-green-700 text-white"
                    : "bg-[#CB0000] hover:bg-[#6900FF] text-white"
                }`}
              >
                {inCart ? (
                  <span className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    In Cart
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Plus className="w-5 h-5" />
                    Add to Cart
                  </span>
                )}
              </Button>
              <Link href={`/product/${product.slug}`}>
                <Button
                  variant="outline"
                  className="py-3 px-4 border-gray-300 hover:border-[#070707]"
                  onClick={onClose}
                >
                  <ExternalLink className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
