"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ShoppingBag,
  Trash2,
  Shield,
  Zap,
  AlertCircle,
  Package,
  Sparkles,
  ChevronRight,
  Check,
  Gift,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCartStore } from "@/lib/store/cart-store";
import { useVolumeTierStore } from "@/lib/store/volume-tier-store";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPrice } from "@/lib/currency";

export function CartDrawer() {
  const {
    items,
    removeItem,
    getTotal,
    getSavings,
    isOpen,
    closeCart,
    getVolumeDiscount,
    getNextTierInfo,
    getFinalTotal,
  } = useCartStore();
  const { fetchTiers } = useVolumeTierStore();
  const currency = useCurrency();
  const total = getTotal();
  const savings = getSavings();
  const volumeDiscount = getVolumeDiscount();
  const nextTierInfo = getNextTierInfo();
  const finalTotal = getFinalTotal();

  // Fetch dynamic volume tier settings on mount
  useEffect(() => {
    fetchTiers();
  }, [fetchTiers]);

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && closeCart()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[480px] p-0 border-l border-white/10 bg-linear-to-b from-white via-white to-gray-50/80 backdrop-blur-xl flex flex-col overflow-hidden"
      >
        {/* Decorative gradient orbs */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-linear-to-br from-us-primary/5 to-purple-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-linear-to-tr from-purple-600/5 to-(--us-primary)/5 rounded-full blur-3xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

        {/* Header */}
        <SheetHeader className="relative px-6 pt-6 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-heading text-2xl font-bold text-us-headline flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-linear-to-br from-us-headline to-[#333] flex items-center justify-center shadow-lg shadow-black/20">
                <ShoppingBag className="w-5 h-5 text-white" />
              </div>
              Your Cart
              {items.length > 0 && (
                <span className="ml-1 px-2.5 py-0.5 bg-us-primary text-white text-sm font-bold rounded-full">
                  {items.length}
                </span>
              )}
            </SheetTitle>
          </div>
        </SheetHeader>

        {items.length === 0 ? (
          /* Empty Cart State */
          <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
            <div className="relative mb-8">
              {/* Animated rings */}
              <div className="absolute inset-0 w-32 h-32 rounded-full bg-linear-to-r from-us-primary/10 to-purple-600/10 animate-pulse" />
              <div className="relative w-32 h-32 rounded-full bg-linear-to-br from-gray-100 to-gray-50 flex items-center justify-center shadow-inner">
                <ShoppingBag className="w-14 h-14 text-gray-300" />
              </div>
            </div>
            <h3 className="font-heading text-2xl font-bold text-us-headline mb-3">
              Your cart is empty
            </h3>
            <p className="text-gray-500 text-center mb-8 max-w-[280px]">
              Browse our collection and add products you love to get started.
            </p>
            <Button
              onClick={closeCart}
              asChild
              className="bg-linear-to-r from-us-primary to-[#FF6B6B] hover:from-purple-600 hover:to-[#9B4DFF] text-white font-semibold px-8 py-6 rounded-2xl shadow-lg shadow-(--us-primary)/20 hover:shadow-purple-600/20 transition-all duration-300 hover:-translate-y-0.5"
            >
              <Link href="/shop">
                <Sparkles className="w-5 h-5 mr-2" />
                Explore Products
              </Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              <div className="space-y-4">
                {items.map((item, index) => (
                  <div
                    key={item.product.id}
                    className="group relative bg-white rounded-2xl p-4 border border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <div className="flex gap-4">
                      {/* Product Image */}
                      <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-linear-to-br from-gray-100 to-gray-50 shrink-0 shadow-inner">
                        {item.product.image ? (
                          <Image
                            src={item.product.image}
                            alt={item.product.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <Package className="w-8 h-8 text-gray-300" />
                          </div>
                        )}
                        {/* Format badge */}
                        <div className="absolute bottom-1 left-1 right-1">
                          <span className="block text-[10px] font-medium text-center bg-white/90 backdrop-blur-sm rounded-md py-0.5 text-gray-600 truncate">
                            {item.product.formatLabel}
                          </span>
                        </div>
                      </div>

                      {/* Product Info */}
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-us-headline truncate mb-1">
                          {item.product.name}
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-bold text-us-primary">
                            {formatPrice(item.product.price, currency)}
                          </span>
                          {item.product.originalPrice && (
                            <span className="text-sm text-gray-400 line-through">
                              {formatPrice(
                                item.product.originalPrice,
                                currency
                              )}
                            </span>
                          )}
                        </div>
                        {item.product.originalPrice && (
                          <span className="inline-block mt-1 text-xs font-medium text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                            Save{" "}
                            {formatPrice(
                              item.product.originalPrice - item.product.price,
                              currency
                            )}
                          </span>
                        )}
                      </div>

                      {/* Remove Button */}
                      <button
                        onClick={() => removeItem(item.product.id)}
                        className="absolute top-3 right-3 w-8 h-8 rounded-full bg-gray-50 hover:bg-red-50 flex items-center justify-center text-gray-400 hover:text-red-500 transition-all duration-200 opacity-0 group-hover:opacity-100"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="relative px-6 pb-6 pt-4 bg-linear-to-t from-gray-50 to-transparent space-y-4">
              {/* Savings Badge */}
              {savings > 0 && (
                <div className="flex items-center gap-3 p-4 bg-linear-to-r from-green-50 to-emerald-50 rounded-2xl border border-green-100">
                  <div className="w-10 h-10 rounded-xl bg-linear-to-br from-green-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-green-500/20">
                    <Zap className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-bold text-green-700">
                      You're saving {formatPrice(savings, currency)}!
                    </p>
                    <p className="text-xs text-green-600">
                      Great choice on these deals
                    </p>
                  </div>
                </div>
              )}

              {/* Volume Tier Discount */}
              {volumeDiscount.tier && (
                <div className="flex items-center gap-3 p-4 bg-linear-to-r from-purple-50 to-violet-50 rounded-2xl border border-purple-100">
                  <div className="w-10 h-10 rounded-xl bg-linear-to-br from-purple-600 to-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
                    <Gift className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="font-bold text-purple-600">
                      {volumeDiscount.tier.label}:{" "}
                      {volumeDiscount.discountPercent}% OFF!
                    </p>
                    <p className="text-xs text-purple-600">
                      Volume discount saves you $
                      {volumeDiscount.discountAmount.toFixed(2)}
                    </p>
                  </div>
                </div>
              )}

              {/* Next Tier Teaser */}
              {nextTierInfo &&
                nextTierInfo.nextTier &&
                !nextTierInfo.currentTier && (
                  <div className="flex items-center gap-3 p-4 bg-linear-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
                    <div className="w-10 h-10 rounded-xl bg-linear-to-br from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="font-bold text-blue-700">
                        Unlock {nextTierInfo.nextTier.discountPercent}% Volume
                        Discount!
                      </p>
                      <p className="text-xs text-blue-600">
                        Add {nextTierInfo.itemsNeeded} more item
                        {nextTierInfo.itemsNeeded !== 1 ? "s" : ""} to save more
                      </p>
                    </div>
                  </div>
                )}

              {/* Upgrade Tier Teaser */}
              {nextTierInfo &&
                nextTierInfo.nextTier &&
                nextTierInfo.currentTier && (
                  <div className="text-center py-2">
                    <p className="text-xs text-purple-600">
                      🚀 Add {nextTierInfo.itemsNeeded} more to upgrade to{" "}
                      {nextTierInfo.nextTier.discountPercent}% off!
                    </p>
                  </div>
                )}

              {/* All Sales Final Notice */}
              <div className="flex items-start gap-3 p-4 bg-amber-50/50 rounded-2xl border border-amber-100">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">
                    All Sales Final
                  </p>
                  <p className="text-xs text-amber-700 mt-0.5">
                    Digital products are non-refundable after purchase.
                  </p>
                </div>
              </div>

              {/* Totals */}
              <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-medium text-us-headline">
                    ${(total + savings).toFixed(2)}
                  </span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-green-600 font-medium">
                      Product Discounts
                    </span>
                    <span className="font-medium text-green-600">
                      -${savings.toFixed(2)}
                    </span>
                  </div>
                )}
                {volumeDiscount.discountAmount > 0 && (
                  <div className="flex justify-between items-center">
                    <span className="text-purple-600 font-medium">
                      Volume Discount ({volumeDiscount.discountPercent}%)
                    </span>
                    <span className="font-medium text-purple-600">
                      -${volumeDiscount.discountAmount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="h-px bg-linear-to-r from-transparent via-gray-200 to-transparent" />
                <div className="flex justify-between items-center">
                  <span className="font-heading font-bold text-lg text-us-headline">
                    Total
                  </span>
                  <span className="font-heading font-bold text-2xl bg-linear-to-r from-us-primary to-[#FF6B6B] bg-clip-text text-transparent">
                    ${finalTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="flex items-center justify-center gap-6 py-2">
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                    <Shield className="w-3 h-3" />
                  </div>
                  <span>Secure Checkout</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                    <Zap className="w-3 h-3" />
                  </div>
                  <span>Instant Delivery</span>
                </div>
              </div>

              {/* Checkout Button */}
              <Button
                asChild
                className="w-full bg-linear-to-r from-us-primary to-[#FF6B6B] hover:from-purple-600 hover:to-[#9B4DFF] text-white font-bold py-7 text-lg rounded-2xl shadow-lg shadow-(--us-primary)/20 hover:shadow-purple-600/20 transition-all duration-300 hover:-translate-y-0.5 group"
              >
                <Link href="/checkout" onClick={closeCart}>
                  <Check className="w-5 h-5 mr-2" />
                  Proceed to Checkout
                  <ChevronRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
              </Button>

              {/* Continue Shopping */}
              <button
                onClick={closeCart}
                className="w-full py-3 text-center text-sm font-medium text-gray-500 hover:text-us-primary transition-colors duration-200"
              >
                Continue Shopping
              </button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
