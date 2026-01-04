"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import {
  ShoppingBag,
  Trash2,
  ArrowRight,
  Shield,
  Zap,
  AlertCircle,
  ArrowLeft,
  Tag,
  Loader2,
  X,
  Check,
  Gift,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useCartStore } from "@/lib/store/cart-store";
import { useVolumeTierStore } from "@/lib/store/volume-tier-store";
import { CrossSellWidget } from "@/components/recommendations/CrossSellWidget";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface AppliedDiscount {
  type: "percentage" | "fixed";
  value: number;
  amount: number;
  code: string;
}

export default function CartPage() {
  const {
    items,
    removeItem,
    getTotal,
    getSavings,
    clearCart,
    getVolumeDiscount,
  } = useCartStore();
  const { fetchTiers } = useVolumeTierStore();
  const total = getTotal();
  const savings = getSavings();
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

  const subtotal = total + savings;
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

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  return (
    <>
      <Header />
      <main className="pt-25 pb-10 min-h-screen glass-page-section">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page Header */}
          <motion.div
            className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="glass-content-card max-w-[1440px] w-full mb-8 rounded-2xl">
              <div className="p-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center">
                        <ShoppingBag className="w-5 h-5 text-[#CB0000]" />
                      </div>
                      <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                        My Cart
                      </h1>
                    </div>
                    <p className="text-[#1a1a1a]/70 mt-1">
                      {items.length} {items.length === 1 ? "item" : "items"}{" "}
                      ready for checkout
                    </p>
                  </div>

                  {items.length > 0 && (
                    <Button
                      variant="ghost"
                      onClick={clearCart}
                      className="text-[#1a1a1a]/50 hover:text-black"
                    >
                      <Trash2 className="w-5 h-5" />
                      Clear Cart
                    </Button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>

          {items.length === 0 ? (
            <motion.div
              className="glass-content-card p-12 text-center"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-[#CB0000]/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
                <ShoppingBag className="w-10 h-10 text-[#1a1a1a]/30" />
              </div>
              <h2 className="font-heading text-2xl font-bold text-[#070707] mb-2">
                Your cart is empty
              </h2>
              <p className="text-[#1a1a1a]/60 mb-8 max-w-md mx-auto">
                Discover premium digital products designed to accelerate your
                growth.
              </p>
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-purple-600 text-white font-bold px-8 py-6 rounded-full text-lg shadow-lg hover:shadow-xl transition-all duration-300 group">
                  Browse Products
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </motion.div>
          ) : (
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Cart Items */}
              <div className="lg:col-span-2 space-y-4">
                {items.map((item, index) => (
                  <motion.div
                    key={item.product.id}
                    className="glass-feature-card p-6 flex gap-6"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -100 }}
                    transition={{
                      duration: 0.3,
                      delay: shouldAnimate ? index * 0.05 : 0,
                    }}
                    layout
                  >
                    {/* Product Image */}
                    <div className="w-24 h-24 bg-linear-to-br from-gray-100 to-gray-50 rounded-xl flex items-center justify-center shrink-0 overflow-hidden relative">
                      {item.product.image &&
                      item.product.image !== "/products/default.png" ? (
                        <Image
                          src={item.product.image}
                          alt={item.product.name}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-16 h-20 bg-linear-to-br from-gray-200 to-gray-300 rounded-lg shadow">
                          <div className="p-2">
                            <div className="h-1.5 bg-gray-400 rounded mb-1.5 w-3/4" />
                            <div className="h-1.5 bg-gray-400 rounded mb-1.5" />
                            <div className="h-1.5 bg-gray-400 rounded w-1/2" />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Product Info */}
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <Link
                            href={`/product/${item.product.slug}`}
                            className="font-heading font-bold text-lg text-[#070707] hover:text-[#CB0000] transition-colors"
                          >
                            {item.product.name}
                          </Link>
                          <p className="text-sm text-gray-500 mt-1">
                            {item.product.categoryLabel == "Bundle"
                              ? ""
                              : item.product.categoryLabel + " • "}
                            {item.product.formatLabel}
                          </p>
                        </div>
                        <button
                          onClick={() => removeItem(item.product.id)}
                          className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3 mt-4">
                        <span className="font-heading font-bold text-xl text-[#CB0000]">
                          ${item.product.price}
                        </span>
                        {item.product.originalPrice && (
                          <span className="text-gray-400 line-through">
                            ${item.product.originalPrice}
                          </span>
                        )}
                        {item.product.originalPrice && (
                          <span className="text-sm text-green-600 font-medium">
                            Save $
                            {item.product.originalPrice - item.product.price}
                          </span>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Cross-Sell Recommendations */}
                <CrossSellWidget
                  cartIds={items.map((item) => item.product.id)}
                  title="You Might Also Like"
                  suppressDrawer={true}
                />

                {/* Continue Shopping */}
                <Link
                  href="/shop"
                  className="flex items-center text-[#1a1a1a]/60 hover:text-[#CB0000] transition-colors mt-4 group"
                >
                  <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
                  Continue Shopping
                </Link>
              </div>

              {/* Order Summary */}
              <div className="lg:col-span-1 sticky">
                <motion.div
                  className="glass-content-card p-6 sticky top-28"
                  initial={shouldAnimate ? { opacity: 0, x: 20 } : undefined}
                  animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
                  transition={{ duration: 0.5, delay: 0.2 }}
                >
                  <h2 className="font-heading font-bold text-xl mb-6">
                    Order Summary
                  </h2>

                  <div className="space-y-3 mb-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Subtotal</span>
                      <span className="font-medium">
                        ${subtotal.toFixed(2)}
                      </span>
                    </div>
                    {savings > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Discount</span>
                        <span className="font-medium">
                          -${savings.toFixed(2)}
                        </span>
                      </div>
                    )}
                    {appliedDiscount && appliedDiscount.amount > 0 && (
                      <div className="flex justify-between text-green-600">
                        <span>Coupon ({appliedDiscount.code})</span>
                        <span className="font-medium">
                          -${appliedDiscount.amount.toFixed(2)}
                        </span>
                      </div>
                    )}
                    {volumeDiscountAmount > 0 && (
                      <div className="flex justify-between text-blue-600">
                        <span className="flex items-center gap-1">
                          <Gift className="w-4 h-4" />
                          {volumeDiscount.tier?.label || "Volume Discount"} (
                          {volumeDiscount.discountPercent}%)
                        </span>
                        <span className="font-medium">
                          -${volumeDiscountAmount.toFixed(2)}
                        </span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-heading font-bold">Total</span>
                      <span className="font-heading font-bold text-xl">
                        ${finalTotal.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Savings Badge */}
                  {(savings > 0 ||
                    discountAmount > 0 ||
                    volumeDiscountAmount > 0) && (
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg mb-6">
                      <Zap className="w-5 h-5 text-green-600" />
                      <span className="text-sm font-medium text-green-800">
                        You&apos;re saving $
                        {(
                          savings +
                          discountAmount +
                          volumeDiscountAmount
                        ).toFixed(2)}
                        !
                      </span>
                    </div>
                  )}

                  {/* Discount Code Input */}
                  <div className="mb-6">
                    <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2">
                      <Tag className="w-4 h-4" />
                      Discount Code
                    </label>

                    {appliedDiscount ? (
                      <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-green-600" />
                          <span className="font-mono font-bold text-green-700">
                            {appliedDiscount.code}
                          </span>
                          <span className="text-sm text-green-600">
                            {appliedDiscount.type === "percentage"
                              ? `(${appliedDiscount.value}% OFF)`
                              : `($${appliedDiscount.value} OFF)`}
                          </span>
                        </div>
                        <button
                          onClick={removeDiscount}
                          className="p-1 text-green-600 hover:text-red-500"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          value={discountCode}
                          onChange={(e) =>
                            setDiscountCode(e.target.value.toUpperCase())
                          }
                          placeholder="MYCODE10"
                          className="uppercase"
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              applyDiscount();
                            }
                          }}
                        />
                        <Button
                          variant="outline"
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

                  {/* All Sales Final Notice */}
                  <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg mb-6">
                    <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800">
                      <strong>All Sales Final</strong> - Digital products are
                      non-refundable after purchase.
                    </p>
                  </div>

                  {/* Checkout Button */}
                  <Link
                    href={`/checkout${appliedDiscount ? `?discount=${appliedDiscount.code}` : ""}`}
                  >
                    <Button className="w-full bg-[#CB0000] hover:bg-purple-600 text-white font-bold py-4 text-lg transition-all duration-300">
                      Proceed to Checkout
                      <ArrowRight className="w-5 h-5 ml-2" />
                    </Button>
                  </Link>

                  {/* Trust Badges */}
                  <div className="flex items-center justify-center gap-6 mt-6 pt-6 border-t border-gray-200/60">
                    <div className="flex items-center gap-1.5 text-[#1a1a1a]/50 text-xs">
                      <Shield className="w-4 h-4" />
                      <span>Secure</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[#1a1a1a]/50 text-xs">
                      <Zap className="w-4 h-4" />
                      <span>Instant Delivery</span>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
