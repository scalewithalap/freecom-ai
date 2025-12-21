"use client";

import { ShoppingBag, Trash2, Shield, Zap, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useCartStore } from "@/lib/store/cart-store";
import Link from "next/link";

export function CartDrawer() {
  const { items, removeItem, getTotal, getSavings, isOpen, closeCart } =
    useCartStore();
  const total = getTotal();
  const savings = getSavings();

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && closeCart()}>
      <SheetContent className="w-full sm:max-w-md bg-white flex flex-col">
        <SheetHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <SheetTitle className="font-heading text-xl font-bold flex items-center gap-2">
              <ShoppingBag className="w-5 h-5" />
              Your Cart
              {items.length > 0 && (
                <span className="text-sm font-normal text-gray-500">
                  ({items.length} {items.length === 1 ? "item" : "items"})
                </span>
              )}
            </SheetTitle>
          </div>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-12">
            <ShoppingBag className="w-16 h-16 text-gray-300 mb-4" />
            <h3 className="font-heading text-lg font-semibold text-gray-900 mb-2">
              Your cart is empty
            </h3>
            <p className="text-gray-500 text-sm text-center mb-6">
              Browse our products and add something you love!
            </p>
            <Button
              onClick={closeCart}
              asChild
              className="bg-[#CB0000] hover:bg-[#6900FF] text-white"
            >
              <Link href="/shop">Browse Products</Link>
            </Button>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto py-4">
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.product.id}
                    className="flex gap-4 p-3 bg-gray-50 rounded-lg"
                  >
                    {/* Product Image */}
                    <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-6 h-6 text-gray-400" />
                    </div>

                    {/* Product Info */}
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-gray-900 truncate">
                        {item.product.name}
                      </h4>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.product.formatLabel}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="font-bold text-[#CB0000]">
                          ${item.product.price}
                        </span>
                        {item.product.originalPrice && (
                          <span className="text-xs text-gray-400 line-through">
                            ${item.product.originalPrice}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Remove Button */}
                    <button
                      onClick={() => removeItem(item.product.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Order Summary */}
            <div className="border-t pt-4 space-y-4">
              {/* Savings Notice */}
              {savings > 0 && (
                <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg">
                  <Zap className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium text-green-800">
                    You&apos;re saving ${savings.toFixed(2)}!
                  </span>
                </div>
              )}

              {/* All Sales Final Notice */}
              <div className="flex items-start gap-2 p-3 bg-amber-50 rounded-lg">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-800">
                  <strong>All Sales Final</strong> - Digital products are
                  non-refundable after purchase.
                </p>
              </div>

              {/* Totals */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">${total.toFixed(2)}</span>
                </div>
                {savings > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-green-600">Discount</span>
                    <span className="font-medium text-green-600">
                      -${savings.toFixed(2)}
                    </span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between">
                  <span className="font-heading font-bold">Total</span>
                  <span className="font-heading font-bold text-lg">
                    ${total.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="flex items-center justify-center gap-4 py-2">
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Shield className="w-4 h-4" />
                  <span>Secure</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Zap className="w-4 h-4" />
                  <span>Instant Delivery</span>
                </div>
              </div>

              {/* Checkout Button */}
              <Button
                asChild
                className="w-full bg-[#CB0000] hover:bg-[#6900FF] text-white font-semibold py-3 text-base transition-all duration-300"
              >
                <Link href="/checkout" onClick={closeCart}>
                  Proceed to Checkout
                </Link>
              </Button>

              {/* Continue Shopping */}
              <button
                onClick={closeCart}
                className="w-full text-center text-sm text-gray-500 hover:text-[#CB0000] transition-colors"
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
