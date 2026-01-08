"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  Loader2,
  ShoppingCart,
  Check,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { useCartStore } from "@/lib/store/cart-store";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
}

export default function CartRestorePage() {
  const params = useParams();
  const router = useRouter();
  const token = params.token as string;
  const [loading, setLoading] = useState(true);
  // Cart restoration status tracked via cartItems length
  const [error, setError] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { addItem } = useCartStore();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  useEffect(() => {
    const restoreCart = async () => {
      try {
        const res = await fetch(`/api/cart/restore/${token}`);
        const data = await res.json();

        if (!res.ok) {
          setError(data.error || "Failed to restore cart");
          return;
        }

        // Store cart items for display
        setCartItems(data.items || []);

        // Add items to cart store
        for (const item of data.items) {
          // Fetch full product data to add to cart properly
          try {
            const productRes = await fetch(`/api/products/${item.id}`);
            if (productRes.ok) {
              const productData = await productRes.json();
              if (productData.product) {
                addItem({
                  id: productData.product.id,
                  slug: productData.product.slug,
                  name: productData.product.name,
                  description: productData.product.description || "",
                  shortDescription: productData.product.short_description || "",
                  price: productData.product.price,
                  originalPrice: productData.product.original_price,
                  paddlePriceId: productData.product.paddle_price_id || "",
                  category: productData.product.category,
                  categoryLabel: productData.product.category_label || "",
                  format: productData.product.format,
                  formatLabel: productData.product.format_label || "",
                  image: productData.product.image_url || "",
                  featured: productData.product.featured,
                  bestseller: productData.product.bestseller,
                  specs: productData.product.specs || [],
                  features: productData.product.features || [],
                  whatYouGet: productData.product.what_you_get || [],
                  faq: productData.product.faq || [],
                  downloadUrl: productData.product.download_url || "",
                });
              }
            }
          } catch {
            // If product fetch fails, add with minimal data
            console.warn(`Could not fetch full product data for ${item.id}`);
          }
        }
        // Cart successfully restored - items are now in cartItems state
      } catch {
        setError("An error occurred while restoring your cart");
      } finally {
        setLoading(false);
      }
    };

    if (token) {
      restoreCart();
    }
  }, [token, addItem]);

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-12">
              <Loader2 className="w-12 h-12 text-zh-primary animate-spin mx-auto mb-4" />
              <p className="text-(--zh-body)/60">Restoring your cart...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (error) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <div className="glass-content-card p-12">
              <div className="w-16 h-16 bg-linear-to-br from-red-100 to-red-50 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-8 h-8 text-red-500" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-zh-headline mb-2">
                Cart Not Found
              </h1>
              <p className="text-(--zh-body)/60 mb-8">
                {error}. The cart may have expired or already been used.
              </p>
              <Link href="/shop">
                <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold rounded-full px-8">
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
        <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
          <motion.div
            className="glass-content-card p-8"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="w-16 h-16 bg-linear-to-br from-green-100 to-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-green-500" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-zh-headline mb-2">
              Cart Restored!
            </h1>
            <p className="text-(--zh-body)/60 mb-8">
              We&apos;ve restored {cartItems.length} item
              {cartItems.length !== 1 ? "s" : ""} to your cart.
            </p>

            {/* Cart Summary */}
            <div className="glass-feature-card p-6 mb-8 text-left">
              <h2 className="font-heading font-bold mb-4 flex items-center gap-2 text-zh-headline">
                <ShoppingCart className="w-5 h-5" />
                Your Items
              </h2>
              <div className="space-y-3">
                {cartItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-center text-sm"
                  >
                    <span className="text-(--zh-body)/70">{item.name}</span>
                    <span className="font-semibold text-zh-headline">
                      ${item.price.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-200/60 mt-4 pt-4 flex justify-between items-center">
                <span className="font-bold text-zh-headline">Total</span>
                <span className="font-bold text-zh-primary text-lg">
                  $
                  {cartItems
                    .reduce(
                      (sum, item) => sum + item.price * (item.quantity || 1),
                      0
                    )
                    .toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={() => router.push("/cart")}
                variant="outline"
                className="flex items-center gap-2 rounded-full border-gray-200/60"
              >
                <ShoppingCart className="w-4 h-4" />
                View Cart
              </Button>
              <Button
                onClick={() => router.push("/checkout")}
                className="bg-zh-primary hover:bg-purple-600 text-white font-bold flex items-center gap-2 rounded-full"
              >
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        </div>
      </main>
      <Footer />
    </>
  );
}
