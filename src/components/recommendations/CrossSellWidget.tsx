"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Package, Plus, Check } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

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
}

interface CrossSellWidgetProps {
  cartIds: string[];
  title?: string;
  compact?: boolean;
}

export function CrossSellWidget({
  cartIds,
  title = "Complete Your Order",
  compact = false,
}: CrossSellWidgetProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem, isInCart } = useCartStore();

  useEffect(() => {
    async function fetchProducts() {
      if (cartIds.length === 0) {
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(
          `/api/recommendations?type=crossSell&cartIds=${cartIds.join(",")}&limit=3`
        );
        const data = await res.json();

        // If no cross-sell products, try popular products
        if (!data.products || data.products.length === 0) {
          const popularRes = await fetch(
            `/api/recommendations?type=popular&limit=3`
          );
          const popularData = await popularRes.json();
          // Filter out products already in cart
          const filtered = (popularData.products || []).filter(
            (p: Product) => !cartIds.includes(p.id)
          );
          setProducts(filtered);
        } else {
          setProducts(data.products);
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
      featured: false,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: [],
      faq: [],
      downloadUrl: "",
    });
    toast.success(`${product.name} added to cart!`);
  };

  if (loading || products.length === 0) {
    return null;
  }

  if (compact) {
    return (
      <div className="bg-gray-50 rounded-xl p-4 mt-4">
        <h3 className="font-heading font-bold text-sm text-[#070707] mb-3">
          {title}
        </h3>
        <div className="space-y-3">
          {products.slice(0, 2).map((product) => {
            const inCart = isInCart(product.id);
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
                </div>
                <div className="flex-1 min-w-0">
                  <Link href={`/product/${product.slug}`}>
                    <p className="text-sm font-medium text-[#070707] truncate hover:text-[#CB0000]">
                      {product.name}
                    </p>
                  </Link>
                  <p className="text-sm font-bold text-[#CB0000]">
                    ${product.price}
                  </p>
                </div>
                <button
                  onClick={() => handleAddToCart(product)}
                  disabled={inCart}
                  className={`p-2 rounded-lg transition-colors ${
                    inCart
                      ? "bg-green-100 text-green-600"
                      : "bg-[#CB0000] text-white hover:bg-[#6900FF]"
                  }`}
                >
                  {inCart ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200">
      <h3 className="font-heading font-bold text-lg text-[#070707] mb-4">
        {title}
      </h3>
      <div className="space-y-4">
        {products.map((product) => {
          const inCart = isInCart(product.id);
          return (
            <div
              key={product.id}
              className="flex items-center gap-4 p-3 rounded-lg border border-gray-100 hover:border-gray-200 transition-colors"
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
                <Link href={`/product/${product.slug}`}>
                  <h4 className="font-medium text-[#070707] hover:text-[#CB0000] transition-colors line-clamp-1">
                    {product.name}
                  </h4>
                </Link>
                <p className="text-sm text-gray-500 line-clamp-1">
                  {product.short_description}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <span className="font-bold text-[#CB0000]">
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
              <Button
                onClick={() => handleAddToCart(product)}
                size="sm"
                className={`shrink-0 ${
                  inCart
                    ? "bg-green-600 hover:bg-green-700"
                    : "bg-[#CB0000] hover:bg-[#6900FF]"
                }`}
              >
                {inCart ? (
                  <>
                    <Check className="w-4 h-4 mr-1" />
                    Added
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-1" />
                    Add
                  </>
                )}
              </Button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
