"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Package, Crown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Product } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart-store";

interface StickyAddToCartProps {
  product: Product;
  triggerOffset?: number;
  isLocked?: boolean;
}

export function StickyAddToCart({
  product,
  triggerOffset = 600,
  isLocked = false,
}: StickyAddToCartProps) {
  const [isVisible, setIsVisible] = useState(false);
  const { addItem, isInCart } = useCartStore();
  const inCart = isInCart(product.id);

  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;

  useEffect(() => {
    const handleScroll = () => {
      // Show sticky bar when scrolled past the trigger offset
      setIsVisible(window.scrollY > triggerOffset);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [triggerOffset]);

  if (!isVisible) return null;

  return (
    <div className="hidden lg:block fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-md z-50 transform transition-transform duration-300">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-6">
          {/* Product Info */}
          <div className="flex items-center gap-4 min-w-0">
            {/* Product Image */}
            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
              {product.image && product.image !== "/products/default.png" ? (
                <Image
                  src={product.image}
                  alt={product.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <Package className="w-6 h-6 text-gray-400" />
                </div>
              )}
            </div>

            {/* Product Name & Category */}
            <div className="min-w-0">
              <h3 className="font-heading font-bold text-zh-headline truncate text-sm">
                {product.name}
              </h3>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>{product.categoryLabel}</span>
                <span>•</span>
                <span>{product.formatLabel}</span>
              </div>
            </div>
          </div>

          {/* Price & Add to Cart */}
          <div className="flex items-center gap-6 shrink-0">
            {/* Price */}
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-xl text-zh-primary">
                ${product.price}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-gray-400 line-through">
                  ${product.originalPrice}
                </span>
              )}
              {discount > 0 && (
                <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded">
                  -{discount}%
                </span>
              )}
            </div>

            {/* Add to Cart Button or Premium Lock */}
            {isLocked ? (
              <Link href="/pricing">
                <Button className="px-6 font-bold bg-purple-600 hover:bg-purple-700 text-white">
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade to Premium
                </Button>
              </Link>
            ) : (
              <Button
                onClick={() => addItem(product)}
                className={`px-6 font-bold ${
                  inCart
                    ? "bg-green-600 hover:bg-green-700 text-white"
                    : "bg-zh-primary hover:bg-purple-600 text-white"
                }`}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {inCart ? "In Cart" : "Add to Cart"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
