"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  Heart,
  ShoppingCart,
  Loader2,
  Package,
  ArrowLeft,
  Clock,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/store/cart-store";
import { BlogShareButtons } from "@/components/blog/BlogShareButtons";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

interface Product {
  id: string;
  slug: string;
  name: string;
  short_description?: string;
  price: number;
  original_price?: number;
  image_url?: string;
  category?: string;
  category_label?: string;
  format?: string;
  format_label?: string;
}

interface SharedWishlist {
  id: string;
  title: string;
  share_code: string;
  products: Product[];
  views: number;
  created_at: string;
  expires_at: string;
}

export default function SharedWishlistPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  const [wishlist, setWishlist] = useState<SharedWishlist | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addItem, isInCart } = useCartStore();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  useEffect(() => {
    async function fetchWishlist() {
      try {
        const res = await fetch(`/api/wishlist/share?code=${code}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Failed to load wishlist");
        } else {
          setWishlist(data.wishlist);
        }
      } catch (err) {
        console.error("Error fetching wishlist:", err);
        setError("Failed to load wishlist");
      } finally {
        setLoading(false);
      }
    }

    fetchWishlist();
  }, [code]);

  const handleAddToCart = (product: Product) => {
    // Type-safe category and format with fallbacks
    type ProductCategory =
      | "business"
      | "mindset"
      | "ai"
      | "productivity"
      | "bundle";
    type ProductFormat =
      | "ebook"
      | "notion"
      | "prompt-pack"
      | "course"
      | "templates"
      | "bundle";

    const validCategories: ProductCategory[] = [
      "business",
      "mindset",
      "ai",
      "productivity",
      "bundle",
    ];
    const validFormats: ProductFormat[] = [
      "ebook",
      "notion",
      "prompt-pack",
      "course",
      "templates",
      "bundle",
    ];

    const category = validCategories.includes(
      product.category as ProductCategory
    )
      ? (product.category as ProductCategory)
      : "business";
    const format = validFormats.includes(product.format as ProductFormat)
      ? (product.format as ProductFormat)
      : "ebook";

    addItem({
      id: product.id,
      slug: product.slug,
      name: product.name,
      description: "",
      shortDescription: product.short_description || "",
      price: product.price,
      originalPrice: product.original_price,
      paddlePriceId: "",
      category,
      categoryLabel: product.category_label || "",
      format,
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
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12">
              <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (error || !wishlist) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/20 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-[#CB0000]" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-[#070707] mb-2">
                {error === "This wishlist link has expired"
                  ? "Wishlist Expired"
                  : "Wishlist Not Found"}
              </h1>
              <p className="text-[#1a1a1a]/60 mb-6">
                {error || "This wishlist doesn't exist or has been removed."}
              </p>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-8">
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Browse Products
                </Button>
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <motion.div
            className="glass-content-card p-6 mb-8"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Heart className="w-6 h-6 text-[#CB0000] fill-[#CB0000]" />
                  <h1 className="font-heading text-2xl font-bold text-[#070707]">
                    {wishlist.title}
                  </h1>
                </div>
                <div className="flex items-center gap-4 text-sm text-[#1a1a1a]/60">
                  <span>{wishlist.products.length} items</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Shared {new Date(wishlist.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <BlogShareButtons
                  title={`Check out ${wishlist.title}`}
                  description={`A curated wishlist with ${wishlist.products.length} amazing products!`}
                />
              </div>
            </div>
          </motion.div>

          {/* Products Grid */}
          {wishlist.products.length === 0 ? (
            <div className="glass-content-card p-12 text-center">
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-[#1a1a1a]/30" />
              </div>
              <h2 className="font-heading text-xl font-bold text-[#070707] mb-2">
                No products in this wishlist
              </h2>
              <p className="text-[#1a1a1a]/60">
                The products in this wishlist may no longer be available.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {wishlist.products.map((product, index) => {
                const inCart = isInCart(product.id);
                return (
                  <motion.div
                    key={product.id}
                    className="glass-content-card overflow-hidden hover:shadow-lg transition-all"
                    initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                    animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                    transition={{ duration: 0.4, delay: index * 0.05 }}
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
                            <Package className="w-12 h-12 text-gray-300" />
                          </div>
                        )}
                      </div>
                    </Link>
                    <div className="p-4">
                      <div className="flex items-center gap-2 mb-2">
                        {product.category_label && (
                          <Badge variant="secondary" className="text-xs">
                            {product.category_label}
                          </Badge>
                        )}
                      </div>
                      <Link href={`/product/${product.slug}`}>
                        <h3 className="font-heading font-bold text-[#070707] hover:text-[#CB0000] transition-colors line-clamp-2">
                          {product.name}
                        </h3>
                      </Link>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="font-heading font-bold text-[#CB0000]">
                          ${product.price}
                        </span>
                        {product.original_price &&
                          product.original_price > product.price && (
                            <span className="text-sm text-[#1a1a1a]/40 line-through">
                              ${product.original_price}
                            </span>
                          )}
                      </div>
                      <Button
                        onClick={() => handleAddToCart(product)}
                        className={`w-full mt-4 rounded-full font-bold ${
                          inCart
                            ? "bg-green-600 hover:bg-green-700"
                            : "bg-[#CB0000] hover:bg-[#6900FF]"
                        }`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {inCart ? "In Cart" : "Add to Cart"}
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
