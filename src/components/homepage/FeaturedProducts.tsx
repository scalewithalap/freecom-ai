"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, Loader2, Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/products/ProductCard";
import { Product } from "@/lib/data/products";
import { staggerContainer, cardReveal } from "./AnimationVariants";

interface DBProduct {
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
  is_subscriber_exclusive?: boolean;
  paddle_price_id?: string | null;
  specs?: Array<{ label: string; value: string; icon?: string }>;
  features?: string[];
  what_you_get?: string[];
  faq?: Array<{ question: string; answer: string }>;
  download_url?: string;
}

// Convert DB product to Product type
function dbProductToProduct(p: DBProduct): Product {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    shortDescription: p.short_description || "",
    price: p.price,
    originalPrice: p.original_price || undefined,
    paddlePriceId: p.paddle_price_id || "",
    category: p.category as Product["category"],
    categoryLabel: p.category_label || p.category,
    format: p.format as Product["format"],
    formatLabel: p.format_label || p.format,
    image: p.image_url || "/products/default.png",
    featured: p.featured || false,
    bestseller: p.bestseller || false,
    isSubscriberExclusive: p.is_subscriber_exclusive || false,
    specs: (p.specs || []).map((s) => ({
      icon: s.icon || "FileText",
      label: s.label,
      value: s.value,
    })),
    features: p.features || [],
    whatYouGet: p.what_you_get || [],
    faq: p.faq || [],
    downloadUrl: p.download_url || "",
  };
}

export function FeaturedProducts() {
  const prefersReducedMotion = useReducedMotion();
  const [isMounted, setIsMounted] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubscriber, setIsSubscriber] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    fetchProducts();
    fetchSubscription();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/products?featured=true&limit=8");
      if (res.ok) {
        const data = await res.json();
        const dbProducts: DBProduct[] = data.products || [];
        setProducts(dbProducts.map(dbProductToProduct));
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSubscription = async () => {
    try {
      const res = await fetch("/api/subscription");
      if (res.ok) {
        const data = await res.json();
        setIsSubscriber(data.isSubscriber || false);
      }
    } catch {
      // Ignore subscription fetch errors
    }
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
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-us-primary/10 text-us-primary text-sm font-semibold mb-4">
            <Flame className="w-4 h-4" />
            Bestsellers
          </span>
          <h2 className="font-heading text-3xl sm:text-4xl md:text-5xl font-bold text-us-headline mb-6">
            Featured Products
          </h2>
          <p className="text-lg text-(--us-body)/70">
            Our most popular digital resources, trusted by thousands of
            entrepreneurs to streamline their business operations.
          </p>
        </motion.div>

        {/* Products Grid - 4 columns on desktop */}
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-us-primary animate-spin" />
          </div>
        ) : (
          <motion.div
            className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
            initial={shouldAnimate ? "hidden" : undefined}
            whileInView={shouldAnimate ? "visible" : undefined}
            viewport={{ once: true, amount: 0.1 }}
            variants={staggerContainer}
          >
            {products.map((product) => (
              <motion.div key={product.id} variants={cardReveal}>
                <ProductCard
                  product={product}
                  variant="featured"
                  isSubscriber={isSubscriber}
                />
              </motion.div>
            ))}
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
              className="bg-us-primary hover:bg-purple-600 text-white font-bold px-8 py-6 rounded-full group"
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
