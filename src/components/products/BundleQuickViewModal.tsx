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
  TrendingDown,
} from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";

interface BundleProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string | null;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  price: number;
  image_url: string | null;
  featured: boolean;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
}

interface BundleQuickViewModalProps {
  bundle: Bundle | null;
  isOpen: boolean;
  onClose: () => void;
}

export function BundleQuickViewModal({
  bundle,
  isOpen,
  onClose,
}: BundleQuickViewModalProps) {
  const { addItem, isInCart } = useCartStore();
  const [rating, setRating] = useState<number | null>(null);
  const [reviewCount, setReviewCount] = useState<number>(0);

  const inCart = bundle ? isInCart(bundle.id) : false;

  // Fetch ratings
  useEffect(() => {
    if (!bundle || !isOpen) return;
    fetch(`/api/reviews?bundleId=${bundle.id}&limit=1`)
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) {
          setRating(data.stats.averageRating);
          setReviewCount(data.stats.totalReviews);
        }
      })
      .catch(() => {});
  }, [bundle, isOpen]);

  if (!bundle) return null;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Create a minimal product-like object for cart
    addItem({
      id: bundle.id,
      slug: bundle.slug,
      name: bundle.name,
      description: "",
      shortDescription: bundle.short_description,
      price: bundle.price,
      originalPrice: bundle.total_value,
      paddlePriceId: "",
      category: "bundle",
      categoryLabel: "Bundle",
      format: "bundle",
      formatLabel: "Bundle",
      image: bundle.image_url || "/products/default.png",
      featured: bundle.featured,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: [],
      faq: [],
      downloadUrl: "",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0">
        <div className="grid md:grid-cols-2 gap-0">
          {/* Image Section */}
          <div className="relative aspect-square bg-linear-to-br from-[#6900FF]/10 to-[#CB0000]/10">
            {/* Badges */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
              {bundle.featured && (
                <Badge className="bg-[#F5A623] text-white border-0">
                  <Star className="w-3 h-3 mr-1 fill-current" />
                  Featured
                </Badge>
              )}
              <Badge className="bg-[#CB0000] text-white border-0">
                <TrendingDown className="w-3 h-3 mr-1" />
                Save {bundle.savings_percent}%
              </Badge>
            </div>

            {/* Image */}
            {bundle.image_url ? (
              <Image
                src={bundle.image_url}
                alt={bundle.name}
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
              {/* Bundle Badge */}
              <div className="flex items-center gap-2 mb-2">
                <Badge className="bg-[#6900FF] text-white border-0">
                  <Package className="w-3 h-3 mr-1" />
                  Bundle
                </Badge>
                <Badge
                  variant="outline"
                  className="text-gray-600 border-gray-300"
                >
                  {bundle.product_count} Products
                </Badge>
              </div>

              <DialogTitle className="font-heading text-xl md:text-2xl font-bold text-[#070707] leading-tight">
                {bundle.name}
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
            <p className="text-gray-600 text-sm mb-4 line-clamp-2">
              {bundle.short_description}
            </p>

            {/* Included Products */}
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-gray-700 mb-2">
                Includes:
              </h4>
              <div className="space-y-2 max-h-32 overflow-y-auto">
                {bundle.products.slice(0, 5).map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg"
                  >
                    <div className="w-10 h-10 relative rounded overflow-hidden bg-gray-200 shrink-0">
                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          sizes="40px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <Package className="w-5 h-5 text-gray-400" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {product.name}
                      </p>
                      <p className="text-xs text-gray-500">${product.price}</p>
                    </div>
                    <Check className="w-4 h-4 text-green-500 shrink-0" />
                  </div>
                ))}
                {bundle.products.length > 5 && (
                  <p className="text-xs text-gray-500 text-center py-1">
                    +{bundle.products.length - 5} more products
                  </p>
                )}
              </div>
            </div>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Price */}
            <div className="flex items-center gap-3 mb-4">
              <span className="font-heading text-3xl font-bold text-[#CB0000]">
                ${bundle.price}
              </span>
              <span className="text-xl text-gray-400 line-through">
                ${bundle.total_value}
              </span>
              <Badge className="bg-green-100 text-green-700 border-0">
                Save ${bundle.savings}
              </Badge>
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
                    Add Bundle to Cart
                  </span>
                )}
              </Button>
              <Link href={`/bundles/${bundle.slug}`}>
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
