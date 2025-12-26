"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { ShoppingCart, ArrowRight, Star, Loader2, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/store/cart-store";
import { staggerContainer, cardReveal } from "./AnimationVariants";

interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  short_description?: string;
  price: number;
  original_price?: number | null;
  image_url?: string | null;
  category: string;
  category_label?: string;
  format: string;
  format_label?: string;
  featured?: boolean;
  bestseller?: boolean;
  paddle_price_id?: string | null;
  specs?: Array<{ label: string; value: string; icon?: string }>;
  features?: string[];
  what_you_get?: string[];
  faq?: Array<{ question: string; answer: string }>;
  download_url?: string;
}

export function FeaturedProducts() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem, isInCart } = useCartStore();

  useEffect(() => {
    setIsMounted(true);
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products?featured=true&limit=6");
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (e: React.MouseEvent, product: Product) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: product.description,
      shortDescription: product.short_description || "",
      price: product.price,
      originalPrice: product.original_price || undefined,
      paddlePriceId: product.paddle_price_id || "",
      category: (product.category || "business") as
        | "business"
        | "mindset"
        | "ai"
        | "productivity"
        | "bundle",
      categoryLabel: product.category_label || "Product",
      format: (product.format || "templates") as
        | "ebook"
        | "notion"
        | "prompt-pack"
        | "course"
        | "templates"
        | "bundle",
      formatLabel: product.format_label || "Digital",
      image: product.image_url || "/products/default.png",
      featured: product.featured || false,
      bestseller: product.bestseller || false,
      specs: (product.specs || []).map((s) => ({
        label: s.label,
        value: s.value,
        icon: s.icon || "",
      })),
      features: product.features || [],
      whatYouGet: product.what_you_get || [],
      faq: product.faq || [],
      downloadUrl: product.download_url || "",
    });
  };

  const shouldAnimate = isMounted && !prefersReducedMotion;

  // Don't render if no products
  if (!loading && products.length === 0) {
    return null;
  }

  return (
    <section className="py-20 md:py-28 bg-white" aria-label="Featured products">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#CB0000]/10 text-[#CB0000] text-sm font-semibold mb-4">
            <Flame className="w-4 h-4" />
            Bestsellers
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-[#070707] mb-6">
            Featured Products
          </h2>
          <p className="text-lg text-[#1a1a1a]/70">
            Our most popular digital resources, trusted by thousands of
            entrepreneurs to streamline their business operations.
          </p>
        </motion.div>

        {/* Products Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin" />
          </div>
        ) : (
          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {products.map((product) => {
              const inCart = isInCart(product.id);

              return (
                <motion.div key={product.id} variants={cardReveal}>
                  <Link
                    href={`/product/${product.slug}`}
                    className="group block glass-card rounded-2xl overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                  >
                    {/* Image */}
                    <div className="relative aspect-4/3 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
                      {/* Badges */}
                      <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
                        {product.bestseller && (
                          <Badge className="bg-[#F5A623] text-white border-0 font-bold shadow-sm">
                            <Star className="w-3 h-3 mr-1 fill-current" />
                            Bestseller
                          </Badge>
                        )}
                        {product.featured && !product.bestseller && (
                          <Badge className="bg-[#6900FF] text-white border-0 font-bold shadow-sm">
                            Featured
                          </Badge>
                        )}
                      </div>

                      {/* Format Badge */}
                      <Badge className="absolute top-4 right-4 z-10 bg-white/80 backdrop-blur-sm text-gray-700 border-0 text-xs">
                        {product.format_label}
                      </Badge>

                      {product.image_url ? (
                        <Image
                          src={product.image_url}
                          alt={product.name}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-[#CB0000]/5 to-[#6900FF]/5">
                          <span className="text-4xl font-heading font-bold text-gray-200">
                            {product.name.charAt(0)}
                          </span>
                        </div>
                      )}

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Quick Add Button */}
                      <Button
                        onClick={(e) => handleAddToCart(e, product)}
                        className={`absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 translate-y-4 group-hover:translate-y-0 transition-all duration-300 ${
                          inCart
                            ? "bg-green-600 hover:bg-green-700"
                            : "bg-[#CB0000] hover:bg-[#6900FF]"
                        } text-white font-semibold`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {inCart ? "Added to Cart" : "Add to Cart"}
                      </Button>
                    </div>

                    {/* Content */}
                    <div className="p-5">
                      {/* Category */}
                      <p className="text-xs font-medium text-[#6900FF] uppercase tracking-wide mb-2">
                        {product.category_label}
                      </p>

                      {/* Title */}
                      <h3 className="font-heading text-lg font-bold text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors line-clamp-2">
                        {product.name}
                      </h3>

                      {/* Description */}
                      <p className="text-sm text-[#1a1a1a]/60 mb-4 line-clamp-2">
                        {product.short_description || product.description}
                      </p>

                      {/* Price */}
                      <div className="flex items-center justify-between pt-4 border-t">
                        <div className="flex items-baseline gap-2">
                          <span className="font-heading text-xl font-bold text-[#070707]">
                            ${product.price}
                          </span>
                          {product.original_price && (
                            <span className="text-gray-400 line-through text-sm">
                              ${product.original_price}
                            </span>
                          )}
                        </div>
                        <span className="text-sm text-[#CB0000] font-medium group-hover:translate-x-1 transition-transform inline-flex items-center gap-1">
                          View Details
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        )}

        {/* View All CTA */}
        <motion.div
          className="text-center mt-12"
          initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ delay: 0.3 }}
        >
          <Link href="/shop">
            <Button
              size="lg"
              className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold px-8 py-6 rounded-full group"
            >
              Browse All Products
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
