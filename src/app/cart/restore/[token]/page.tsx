"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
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
  const [restored, setRestored] = useState(false);
  const [error, setError] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const { addItem } = useCartStore();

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

        setRestored(true);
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
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-lg mx-auto px-4 py-16 text-center">
            <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Restoring your cart...</p>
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
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-lg mx-auto px-4 py-16 text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-8 h-8 text-red-500" />
            </div>
            <h1 className="font-heading text-2xl font-bold text-gray-900 mb-2">
              Cart Not Found
            </h1>
            <p className="text-gray-500 mb-8">
              {error}. The cart may have expired or already been used.
            </p>
            <Link href="/shop">
              <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
                Browse Products
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen bg-gray-50">
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="font-heading text-2xl font-bold text-gray-900 mb-2">
            Cart Restored!
          </h1>
          <p className="text-gray-500 mb-8">
            We&apos;ve restored {cartItems.length} item
            {cartItems.length !== 1 ? "s" : ""} to your cart.
          </p>

          {/* Cart Summary */}
          <div className="bg-white rounded-xl p-6 mb-8 text-left">
            <h2 className="font-heading font-bold mb-4 flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Your Items
            </h2>
            <div className="space-y-3">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between items-center text-sm"
                >
                  <span className="text-gray-700">{item.name}</span>
                  <span className="font-semibold">
                    ${item.price.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t mt-4 pt-4 flex justify-between items-center">
              <span className="font-bold">Total</span>
              <span className="font-bold text-[#CB0000] text-lg">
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
              className="flex items-center gap-2"
            >
              <ShoppingCart className="w-4 h-4" />
              View Cart
            </Button>
            <Button
              onClick={() => router.push("/checkout")}
              className="bg-[#CB0000] hover:bg-[#6900FF] text-white flex items-center gap-2"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
