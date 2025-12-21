"use client";

import { useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { Clock, Package, ShoppingCart, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  useRecentlyViewedStore,
  RecentlyViewedItem,
} from "@/lib/store/recently-viewed-store";
import { useCartStore } from "@/lib/store/cart-store";

interface RecentlyViewedSectionProps {
  type?: "all" | "products" | "bundles";
  title?: string;
  maxItems?: number;
}

export function RecentlyViewedSection({
  type = "all",
  title = "Recently Viewed",
  maxItems = 6,
}: RecentlyViewedSectionProps) {
  const storeItems = useRecentlyViewedStore((state) => state.items);
  const { addItem: addToCart, isInCart } = useCartStore();

  // Compute filtered items using useMemo to avoid setState in useEffect
  const items = useMemo(() => {
    let filteredItems: RecentlyViewedItem[] = storeItems;
    if (type === "products") {
      filteredItems = storeItems.filter((item) => item.type === "product");
    } else if (type === "bundles") {
      filteredItems = storeItems.filter((item) => item.type === "bundle");
    }
    return filteredItems.slice(0, maxItems);
  }, [storeItems, type, maxItems]);

  // Don't render anything if no items (zustand persist handles hydration)
  if (items.length === 0) {
    return null;
  }

  const handleAddToCart = (e: React.MouseEvent, item: RecentlyViewedItem) => {
    e.preventDefault();
    e.stopPropagation();
    // Create a minimal product object for cart
    addToCart({
      id: item.id,
      slug: item.slug,
      name: item.name,
      description: "",
      shortDescription: "",
      price: item.price,
      originalPrice: item.originalPrice,
      paddlePriceId: "",
      category: item.type === "bundle" ? "bundle" : "business",
      categoryLabel: item.type === "bundle" ? "Bundle" : "Product",
      format: item.type === "bundle" ? "bundle" : "ebook",
      formatLabel: item.type === "bundle" ? "Bundle" : "Product",
      image: item.image || "/products/default.png",
      featured: false,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: [],
      faq: [],
      downloadUrl: "",
    });
  };

  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#6900FF]/10 rounded-lg flex items-center justify-center">
              <Clock className="w-5 h-5 text-[#6900FF]" />
            </div>
            <div>
              <h2 className="font-heading text-xl md:text-2xl font-bold text-[#070707]">
                {title}
              </h2>
              <p className="text-sm text-gray-500">
                {items.length} {items.length === 1 ? "item" : "items"}
              </p>
            </div>
          </div>
          {type === "products" && (
            <Link
              href="/shop"
              className="text-[#CB0000] font-semibold hover:text-[#6900FF] transition-colors flex items-center gap-1"
            >
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          )}
          {type === "bundles" && (
            <Link
              href="/bundles"
              className="text-[#CB0000] font-semibold hover:text-[#6900FF] transition-colors flex items-center gap-1"
            >
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          )}
        </div>

        {/* Scrollable Cards */}
        <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide -mx-4 px-4">
          {items.map((item) => {
            const inCart = isInCart(item.id);
            const discount = item.originalPrice
              ? Math.round((1 - item.price / item.originalPrice) * 100)
              : 0;

            return (
              <Link
                key={item.id}
                href={
                  item.type === "bundle"
                    ? `/bundles/${item.slug}`
                    : `/product/${item.slug}`
                }
                className="group shrink-0 w-[280px]"
              >
                <div className="bg-white rounded-xl overflow-hidden border border-gray-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                  {/* Image */}
                  <div className="relative aspect-4/3 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
                    {/* Type Badge */}
                    <div className="absolute top-3 left-3 z-10">
                      <Badge
                        className={`${
                          item.type === "bundle"
                            ? "bg-[#6900FF] text-white"
                            : "bg-white/90 text-[#070707]"
                        } border-0 text-xs font-semibold`}
                      >
                        {item.type === "bundle" ? "Bundle" : "Product"}
                      </Badge>
                    </div>

                    {/* Discount Badge */}
                    {discount > 0 && (
                      <div className="absolute top-3 right-3 z-10">
                        <Badge className="bg-[#CB0000] text-white border-0 text-xs font-bold">
                          -{discount}%
                        </Badge>
                      </div>
                    )}

                    {/* Image */}
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        sizes="280px"
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <Package className="w-12 h-12 text-gray-300" />
                      </div>
                    )}

                    {/* Quick Add Overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center">
                      <Button
                        onClick={(e) => handleAddToCart(e, item)}
                        className={`opacity-0 group-hover:opacity-100 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 ${
                          inCart
                            ? "bg-green-600 hover:bg-green-700"
                            : "bg-[#CB0000] hover:bg-[#6900FF]"
                        } text-white font-semibold shadow-lg`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {inCart ? "In Cart" : "Add to Cart"}
                      </Button>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="p-4">
                    <h3 className="font-heading font-bold text-[#070707] mb-1 line-clamp-1 group-hover:text-[#CB0000] transition-colors">
                      {item.name}
                    </h3>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-lg text-[#070707]">
                        ${item.price}
                      </span>
                      {item.originalPrice && (
                        <span className="text-sm text-gray-400 line-through">
                          ${item.originalPrice}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
