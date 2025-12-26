"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { Package, ArrowRight, Gift, ShoppingCart, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/store/cart-store";
import { staggerContainer, cardReveal } from "./AnimationVariants";

interface BundleProduct {
  id: string;
  name: string;
  image_url: string | null;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  price: number;
  image_url: string | null;
  paddle_price_id: string | null;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
  featured: boolean;
}

export function BundleShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [loading, setLoading] = useState(true);
  const { addItem, isInCart } = useCartStore();

  useEffect(() => {
    setIsMounted(true);
    fetchBundles();
  }, []);

  const fetchBundles = async () => {
    try {
      const res = await fetch("/api/bundles?featured=true&limit=3");
      if (res.ok) {
        const data = await res.json();
        setBundles(data.bundles || []);
      }
    } catch (error) {
      console.error("Error fetching bundles:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToCart = (e: React.MouseEvent, bundle: Bundle) => {
    e.preventDefault();
    e.stopPropagation();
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
  };

  const shouldAnimate = isMounted && !prefersReducedMotion;

  // Don't render section if no bundles
  if (!loading && bundles.length === 0) {
    return null;
  }

  return (
    <section
      className="py-20 md:py-28 section-light-gradient"
      aria-label="Product bundles"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <motion.div
          className="text-center max-w-3xl mx-auto mb-16"
          initial={shouldAnimate ? { opacity: 0, y: 30 } : undefined}
          whileInView={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-100 text-green-700 text-sm font-semibold mb-4">
            <Gift className="w-4 h-4" />
            Save More with Bundles
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-[#070707] mb-6">
            Curated Bundles for
            <br />
            <span className="gradient-text">Maximum Value</span>
          </h2>
          <p className="text-lg text-[#1a1a1a]/70">
            Get more for less with our carefully curated product bundles.
            Designed to give you everything you need at unbeatable prices.
          </p>
        </motion.div>

        {/* Bundles Grid */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-[#CB0000] animate-spin" />
          </div>
        ) : (
          <motion.div
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {bundles.map((bundle) => {
              const inCart = isInCart(bundle.id);

              return (
                <motion.div key={bundle.id} variants={cardReveal}>
                  <Link
                    href={`/bundles/${bundle.slug}`}
                    className="group block glass-card-strong rounded-2xl overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition-all duration-300"
                  >
                    {/* Image */}
                    <div className="relative aspect-16/10 bg-linear-to-br from-gray-100 to-gray-50 overflow-hidden">
                      {/* Savings Badge */}
                      <Badge className="absolute top-4 right-4 z-10 bg-green-500 text-white border-0 font-bold shadow-md">
                        Save {bundle.savings_percent}%
                      </Badge>

                      {bundle.image_url ? (
                        <Image
                          src={bundle.image_url}
                          alt={bundle.name}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="w-16 h-16 text-gray-300" />
                        </div>
                      )}

                      {/* Hover Overlay */}
                      <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Quick Add Button */}
                      <Button
                        onClick={(e) => handleAddToCart(e, bundle)}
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
                    <div className="p-6">
                      <h3 className="font-heading text-xl font-bold text-[#070707] mb-2 group-hover:text-[#CB0000] transition-colors line-clamp-2">
                        {bundle.name}
                      </h3>
                      <p className="text-sm text-[#1a1a1a]/60 mb-4 line-clamp-2">
                        {bundle.short_description || bundle.description}
                      </p>

                      {/* Products Preview */}
                      <div className="flex items-center gap-2 mb-4">
                        <div className="flex -space-x-2">
                          {bundle.products.slice(0, 3).map((product, idx) => (
                            <div
                              key={product.id}
                              className="w-8 h-8 rounded-full border-2 border-white bg-gray-100 overflow-hidden"
                              style={{ zIndex: 3 - idx }}
                            >
                              {product.image_url ? (
                                <Image
                                  src={product.image_url}
                                  alt={product.name}
                                  width={32}
                                  height={32}
                                  className="object-cover w-full h-full"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Package className="w-4 h-4 text-gray-400" />
                                </div>
                              )}
                            </div>
                          ))}
                          {bundle.products.length > 3 && (
                            <div className="w-8 h-8 rounded-full border-2 border-white bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600">
                              +{bundle.products.length - 3}
                            </div>
                          )}
                        </div>
                        <span className="text-sm text-gray-500">
                          {bundle.product_count} products
                        </span>
                      </div>

                      {/* Price */}
                      <div className="flex items-center justify-between pt-4 border-t">
                        <div>
                          <span className="font-heading text-2xl font-bold text-[#070707]">
                            ${bundle.price}
                          </span>
                          <span className="text-gray-400 line-through ml-2 text-sm">
                            ${bundle.total_value}
                          </span>
                        </div>
                        <Badge className="bg-green-100 text-green-700 border-0">
                          ${bundle.savings} off
                        </Badge>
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
          <Link href="/bundles">
            <Button
              variant="outline"
              size="lg"
              className="border-2 border-[#070707] text-[#070707] hover:bg-[#070707] hover:text-white font-bold px-8 py-6 rounded-full group"
            >
              View All Bundles
              <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
