"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Trash2,
  ArrowRight,
  Shield,
  Zap,
  AlertCircle,
  Tag,
  Loader2,
  X,
  Check,
  Sparkles,
  Package,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useCartStore } from "@/lib/store/cart-store";
import { useVolumeTierStore } from "@/lib/store/volume-tier-store";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPrice } from "@/lib/currency";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface AppliedDiscount {
  type: "percentage" | "fixed";
  value: number;
  amount: number;
  code: string;
}

export default function CartPage() {
  const { items, removeItem, getTotal, getVolumeDiscount } = useCartStore();
  const { fetchTiers } = useVolumeTierStore();
  const currency = useCurrency();
  const total = getTotal();
  const volumeDiscount = getVolumeDiscount();

  // Fetch volume tier settings on mount
  useEffect(() => {
    fetchTiers();
  }, [fetchTiers]);

  // Track if we've already restored the discount
  const hasRestoredDiscount = useRef(false);

  // Discount code state - initialize from sessionStorage if available
  const [discountCode, setDiscountCode] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("checkout_applied_discount");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return parsed.code || "";
        } catch {
          return "";
        }
      }
    }
    return "";
  });
  const [appliedDiscount, setAppliedDiscount] =
    useState<AppliedDiscount | null>(null);
  const [discountLoading, setDiscountLoading] = useState(false);
  const [discountError, setDiscountError] = useState("");

  const discountAmount = appliedDiscount?.amount || 0;
  const volumeDiscountAmount = volumeDiscount.discountAmount || 0;
  const finalTotal = Math.max(0, total - discountAmount - volumeDiscountAmount);

  const validateAndApplyDiscount = async (code: string) => {
    if (!code.trim()) return;

    setDiscountLoading(true);
    setDiscountError("");

    try {
      const res = await fetch("/api/discounts/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          subtotal: total,
          cartItems: items.map((item) => ({
            id: item.product.id,
            price: item.product.price,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json();

      if (!data.valid) {
        setDiscountError(data.error || "Invalid discount code");
        setAppliedDiscount(null);
        sessionStorage.removeItem("checkout_applied_discount");
      } else {
        setAppliedDiscount(data.discount);
        setDiscountCode(data.discount.code);
        setDiscountError("");
        // Save to sessionStorage immediately on successful validation
        sessionStorage.setItem(
          "checkout_applied_discount",
          JSON.stringify(data.discount)
        );
      }
    } catch {
      setDiscountError("Failed to validate discount code");
    } finally {
      setDiscountLoading(false);
    }
  };

  // Restore applied discount from sessionStorage on mount
  useEffect(() => {
    if (items.length === 0) return;
    if (hasRestoredDiscount.current) return;

    hasRestoredDiscount.current = true;

    const savedDiscount = sessionStorage.getItem("checkout_applied_discount");
    if (savedDiscount) {
      try {
        const parsed = JSON.parse(savedDiscount);
        if (parsed.code) {
          validateAndApplyDiscount(parsed.code);
        }
      } catch {
        sessionStorage.removeItem("checkout_applied_discount");
      }
    }
  }, [items.length]);

  const applyDiscount = () => validateAndApplyDiscount(discountCode);

  const removeDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCode("");
    setDiscountError("");
    sessionStorage.removeItem("checkout_applied_discount");
  };

  return (
    <>
      <Header />
      <main className="pb-10 min-h-screen glass-page-section">
        <HeroOrbs />
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-12">
          <h1 className="font-heading font-bold text-3xl text-us-headline mb-8 flex items-center gap-3">
            Shopping Cart
            <span className="text-lg font-medium text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
              {items.length} items
            </span>
          </h1>

          <div className="grid lg:grid-cols-3 gap-12 items-start">
            {/* Cart Items */}
            <div className="lg:col-span-2 space-y-6">
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl bg-white shadow-sm overflow-hidden">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-6 flex flex-col sm:flex-row items-center gap-6 group hover:bg-gray-50/50 transition-colors"
                  >
                    {/* Product Image */}
                    <div className="relative w-full sm:w-32 aspect-video sm:aspect-square bg-gray-100 rounded-xl overflow-hidden shrink-0 border border-gray-100">
                      {item.product.image ? (
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="w-8 h-8 text-gray-300" />
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0 text-center sm:text-left">
                      <h4 className="font-heading font-bold text-lg text-us-headline mb-1">
                        {item.product.name}
                      </h4>
                      <p className="text-sm text-gray-500 mb-2">
                        {item.product.category}
                      </p>
                      <div className="flex items-center justify-center sm:justify-start gap-2">
                        <span className="font-bold text-xl text-us-primary">
                          {formatPrice(item.product.price, currency)}
                        </span>
                      </div>
                    </div>

                    {/* Remove Button */}
                    <button
                      onClick={() => removeItem(item.product.id)}
                      className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary Sidebar */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-6 sticky top-24">
                <h2 className="font-heading font-bold text-xl text-us-headline">
                  Order Summary
                </h2>

                {/* Subtotal */}
                <div className="space-y-3">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>{formatPrice(total, currency)}</span>
                  </div>

                  {/* Volume Discount */}
                  {volumeDiscount.discountAmount > 0 && (
                    <div className="flex justify-between text-purple-600 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        Volume Discount
                      </span>
                      <span>
                        -{formatPrice(volumeDiscount.discountAmount, currency)}
                      </span>
                    </div>
                  )}

                  {/* Promo Code Discount */}
                  {appliedDiscount && (
                    <div className="flex justify-between text-green-600 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5" />
                        Discount ({appliedDiscount.code})
                      </span>
                      <span>
                        -{formatPrice(appliedDiscount.amount, currency)}
                      </span>
                    </div>
                  )}

                  <Separator />

                  {/* Total */}
                  <div className="flex justify-between items-baseline">
                    <span className="font-heading font-bold text-lg text-us-headline">
                      Total
                    </span>
                    <span className="font-heading font-bold text-2xl text-us-primary">
                      {formatPrice(finalTotal, currency)}
                    </span>
                  </div>
                </div>

                {/* Discount Input */}
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-2 block">
                    Discount Code
                  </label>
                  {appliedDiscount ? (
                    <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg border border-green-100">
                      <div className="flex items-center gap-2">
                        <Check className="w-4 h-4 text-green-600" />
                        <span className="font-mono font-bold text-green-700">
                          {appliedDiscount.code}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-green-600 font-medium">
                          {appliedDiscount.type === "percentage"
                            ? `(${appliedDiscount.value}% OFF)`
                            : `(${formatPrice(appliedDiscount.value, currency)} OFF)`}
                        </span>
                        <button
                          onClick={removeDiscount}
                          className="p-1 text-green-600 hover:text-red-500 rounded-full hover:bg-green-100 transition-colors"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Input
                        type="text"
                        value={discountCode}
                        onChange={(e) =>
                          setDiscountCode(e.target.value.toUpperCase())
                        }
                        placeholder="ENTER CODE"
                        className="uppercase font-mono"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            applyDiscount();
                          }
                        }}
                      />
                      <Button
                        onClick={applyDiscount}
                        disabled={discountLoading || !discountCode.trim()}
                      >
                        {discountLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          "Apply"
                        )}
                      </Button>
                    </div>
                  )}
                  {discountError && (
                    <p className="text-sm text-red-500 mt-2 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {discountError}
                    </p>
                  )}
                </div>

                <Separator />

                {/* Trust Badges */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Shield className="w-4 h-4 text-green-600" />
                    <span>Secure Checkout</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-gray-500">
                    <Zap className="w-4 h-4 text-amber-500" />
                    <span>Instant Access</span>
                  </div>
                </div>

                {/* Checkout Button */}
                <Link
                  href={`/checkout${
                    appliedDiscount ? `?discount=${appliedDiscount.code}` : ""
                  }`}
                >
                  <Button className="w-full bg-us-primary hover:bg-purple-600 text-white font-bold py-6 text-lg transition-all duration-300 shadow-lg shadow-us-primary/25 hover:shadow-us-primary/40 hover:-translate-y-0.5">
                    Proceed to Checkout
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                </Link>

                <p className="text-xs text-center text-gray-400">
                  Prices and currency are determined by store settings.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
