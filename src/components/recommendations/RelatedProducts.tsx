"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, ChevronLeft, ChevronRight } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { Button } from "@/components/ui/button";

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
  featured?: boolean;
}

interface RelatedProductsProps {
  productId: string;
  title?: string;
  type?: "related" | "frequentlyBought" | "popular";
}

export function RelatedProducts({
  productId,
  title = "You Might Also Like",
  type = "related",
}: RelatedProductsProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [scrollPosition, setScrollPosition] = useState(0);
  const { addItem, isInCart } = useCartStore();

  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch(
          `/api/recommendations?type=${type}&productId=${productId}&limit=8`
        );
        const data = await res.json();
        setProducts(data.products || []);
      } catch (error) {
        console.error("Error fetching related products:", error);
      } finally {
        setLoading(false);
      }
    }

    if (productId) {
      fetchProducts();
    }
  }, [productId, type]);

  const handleAddToCart = (product: Product) => {
    addItem({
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
      featured: product.featured || false,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: [],
      faq: [],
      downloadUrl: "",
    });
  };

  if (loading || products.length === 0) {
    return null;
  }

  const scroll = (direction: "left" | "right") => {
    const container = document.getElementById("related-products-scroll");
    if (container) {
      const scrollAmount = 300;
      const newPosition =
        direction === "left"
          ? scrollPosition - scrollAmount
          : scrollPosition + scrollAmount;
      container.scrollTo({ left: newPosition, behavior: "smooth" });
      setScrollPosition(newPosition);
    }
  };

  return (
    <div className="mt-10">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading text-2xl font-bold text-[#070707] flex items-center gap-3">
          <span className="w-2 h-8 bg-linear-to-b from-[#CB0000] to-[#6900FF] rounded-full" />
          {title}
        </h2>
        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={() => scroll("left")}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => scroll("right")}
            className="p-2 rounded-full bg-gray-100 hover:bg-gray-200 transition-colors"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div
        id="related-products-scroll"
        className="flex gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x snap-mandatory"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {products.map((product) => {
          const inCart = isInCart(product.id);
          return (
            <div
              key={product.id}
              className="shrink-0 w-[260px] bg-white rounded-xl overflow-hidden border border-gray-100 hover:shadow-lg transition-all snap-start"
            >
              <Link href={`/product/${product.slug}`}>
                <div className="relative aspect-4/3 bg-gray-100">
                  {product.image_url ? (
                    <Image
                      src={product.image_url}
                      alt={product.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full">
                      <Package className="w-10 h-10 text-gray-300" />
                    </div>
                  )}
                  {product.featured && (
                    <span className="absolute top-2 left-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                      Featured
                    </span>
                  )}
                </div>
              </Link>
              <div className="p-4">
                <Link href={`/product/${product.slug}`}>
                  <h3 className="font-heading font-bold text-[#070707] hover:text-[#CB0000] transition-colors line-clamp-2 text-sm">
                    {product.name}
                  </h3>
                </Link>
                <div className="flex items-center gap-2 mt-2">
                  <span className="font-heading font-bold text-[#CB0000]">
                    ${product.price}
                  </span>
                  {product.original_price &&
                    product.original_price > product.price && (
                      <span className="text-xs text-gray-400 line-through">
                        ${product.original_price}
                      </span>
                    )}
                </div>
                <Button
                  onClick={() => handleAddToCart(product)}
                  size="sm"
                  className={`w-full mt-3 text-sm ${
                    inCart
                      ? "bg-green-600 hover:bg-green-700"
                      : "bg-[#070707] hover:bg-[#CB0000]"
                  }`}
                >
                  {inCart ? "In Cart" : "Add to Cart"}
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
