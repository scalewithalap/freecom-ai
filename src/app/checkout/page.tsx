"use client";

import { useState, useEffect, Suspense, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { motion, useReducedMotion } from "motion/react";
import {
  Lock,
  ShoppingBag,
  ArrowLeft,
  Check,
  CreditCard,
  Shield,
  Zap,
  Tag,
  X,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Bookmark,
  Gift,
  Heart,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useCartStore } from "@/lib/store/cart-store";
import { usePaddle } from "@/components/providers/paddle-provider";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import { useCurrency } from "@/components/providers/CurrencyProvider";
import { formatPrice } from "@/lib/currency";

interface AppliedDiscount {
  type: "percentage" | "fixed";
  value: number;
  amount: number;
  code: string;
}

interface SubscriberDiscount {
  isSubscriber: boolean;
  discountPercent: number;
  amount: number;
}

// Wrapper component to handle Suspense boundary for useSearchParams
export default function CheckoutPage() {
  return (
    <Suspense fallback={<CheckoutLoading />}>
      <CheckoutContent />
    </Suspense>
  );
}

function CheckoutLoading() {
  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />
        <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
          <div className="glass-content-card p-12">
            <Loader2 className="w-12 h-12 text-us-primary animate-spin mx-auto mb-4" />
            <p className="text-(--us-body)/70">Loading checkout...</p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function CheckoutContent() {
  const searchParams = useSearchParams();
  const { user } = useUser();
  const { items, getTotal, getSavings, getVolumeDiscount } = useCartStore();
  const { openCheckout } = usePaddle();
  const total = getTotal();
  const savings = getSavings();
  const volumeDiscount = getVolumeDiscount();
  const currency = useCurrency();

  const [isProcessing, setIsProcessing] = useState(false);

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

  // Subscriber discount state
  const [subscriberDiscount, setSubscriberDiscount] =
    useState<SubscriberDiscount | null>(null);

  // Order summary collapse state (mobile)
  const [orderSummaryOpen, setOrderSummaryOpen] = useState(false);

  // Save cart state
  const [savingCart, setSavingCart] = useState(false);
  const [savedCartMessage, setSavedCartMessage] = useState("");

  // Gift purchase state
  const [isGift, setIsGift] = useState(false);
  const [giftRecipientEmail, setGiftRecipientEmail] = useState("");
  const [giftRecipientName, setGiftRecipientName] = useState("");
  const [giftMessage, setGiftMessage] = useState("");
  const [giftError, setGiftError] = useState("");

  // Fetch subscription status and volume tier settings on mount
  useEffect(() => {
    const fetchSubscription = async () => {
      try {
        const res = await fetch("/api/subscription");
        if (res.ok) {
          const data = await res.json();
          if (data.isSubscriber && data.discountPercent > 0) {
            setSubscriberDiscount({
              isSubscriber: true,
              discountPercent: data.discountPercent,
              amount: 0, // Will be calculated based on total
            });
          }
        }
      } catch (error) {
        console.error("Failed to fetch subscription:", error);
      }
    };
    fetchSubscription();

    // Also fetch volume tier settings
    import("@/lib/store/volume-tier-store").then(({ useVolumeTierStore }) => {
      useVolumeTierStore.getState().fetchTiers();
    });
  }, []);

  const subtotal = total + savings;

  // Calculate subscriber discount amount based on post-savings total
  const subscriberDiscountAmount = subscriberDiscount?.isSubscriber
    ? total * (subscriberDiscount.discountPercent / 100)
    : 0;

  const couponDiscountAmount = appliedDiscount?.amount || 0;
  const volumeDiscountAmount = volumeDiscount.discountAmount || 0;
  const totalDiscounts =
    subscriberDiscountAmount + couponDiscountAmount + volumeDiscountAmount;
  const finalTotal = Math.max(0, total - totalDiscounts);

  // Validate and apply discount - defined before useEffects that use it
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
    // Only run once items are loaded and we haven't restored yet
    if (items.length === 0) return;
    if (hasRestoredDiscount.current) return;

    hasRestoredDiscount.current = true;

    // Check URL param first
    const discountParam = searchParams.get("discount");
    if (discountParam) {
      setDiscountCode(discountParam);
      validateAndApplyDiscount(discountParam);
      return;
    }

    // Otherwise, restore from sessionStorage
    const savedDiscount = sessionStorage.getItem("checkout_applied_discount");
    if (savedDiscount) {
      try {
        const parsed = JSON.parse(savedDiscount);
        if (parsed.code) {
          // discountCode is already set from useState initializer
          validateAndApplyDiscount(parsed.code);
        }
      } catch {
        sessionStorage.removeItem("checkout_applied_discount");
      }
    }
  }, [items.length, searchParams]);

  const applyDiscount = () => validateAndApplyDiscount(discountCode);

  const removeDiscount = () => {
    setAppliedDiscount(null);
    setDiscountCode("");
    setDiscountError("");
    sessionStorage.removeItem("checkout_applied_discount");
  };

  const validateEmail = (email: string) => {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  };

  const handleSaveCart = async () => {
    const emailToUse = user?.emailAddresses[0]?.emailAddress;
    if (!emailToUse) {
      return; // User must be logged in
    }

    setSavingCart(true);
    try {
      const res = await fetch("/api/cart/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailToUse,
          items: items.map((item) => ({
            id: item.product.id,
            name: item.product.name,
            price: item.product.price,
            quantity: item.quantity,
          })),
        }),
      });
      if (res.ok) {
        setSavedCartMessage(
          "Cart saved! Check your email for a recovery link."
        );
      } else {
        setSavedCartMessage("Failed to save cart. Please try again.");
      }
    } catch {
      setSavedCartMessage("Failed to save cart. Please try again.");
    } finally {
      setSavingCart(false);
      setTimeout(() => setSavedCartMessage(""), 5000);
    }
  };

  const handlePaddleCheckout = async () => {
    if (items.length === 0) return;

    setIsProcessing(true);

    // Generate order ID:US-DDMMYYHHMM-UserNum (e.g., US-1812252357-1)
    const now = new Date();
    const dateStr = [
      now.getDate().toString().padStart(2, "0"),
      (now.getMonth() + 1).toString().padStart(2, "0"),
      now.getFullYear().toString().slice(-2),
      now.getHours().toString().padStart(2, "0"),
      now.getMinutes().toString().padStart(2, "0"),
    ].join("");
    const userNum = user?.id
      ? user.id.slice(-4)
      : now.getMilliseconds().toString().padStart(4, "0");
    const orderId = `US-${dateStr}-${userNum}`;

    // Build Paddle checkout items from cart
    const paddleItems = items.map((item) => ({
      priceId: item.product.paddlePriceId,
      quantity: item.quantity,
    }));

    // Prepare item data to pass to Paddle (will be used by webhook to create order)
    const itemsData = items.map((item) => ({
      id: item.product.id,
      name: item.product.name,
      price: item.product.price,
      downloadUrl: item.product.downloadUrl || "",
    }));

    // Get affiliate referral code from cookie (check via API since httpOnly)
    let affiliateCode = "";
    try {
      const refRes = await fetch("/api/affiliate/track");
      if (refRes.ok) {
        const refData = await refRes.json();
        affiliateCode = refData.referralCode || "";
      }
    } catch {
      // Ignore errors
    }

    // Require user to be logged in
    if (!user) {
      setIsProcessing(false);
      return;
    }
    const checkoutEmail = user.emailAddresses[0]?.emailAddress;

    // Validate gift recipient if gift purchase
    if (isGift) {
      if (!giftRecipientEmail) {
        setGiftError("Please enter recipient's email address");
        setIsProcessing(false);
        return;
      }
      if (!validateEmail(giftRecipientEmail)) {
        setGiftError("Please enter a valid recipient email address");
        setIsProcessing(false);
        return;
      }
      setGiftError("");
    }

    // Open Paddle checkout overlay
    // Order will be created by Paddle webhook ONLY after successful payment
    openCheckout({
      items: paddleItems,
      customer: checkoutEmail ? { email: checkoutEmail } : undefined,
      customData: {
        clerk_id: user.id,
        order_id: orderId,
        discount_code: appliedDiscount?.code || "",
        discount_amount: couponDiscountAmount.toString(),
        subscriber_discount: subscriberDiscountAmount.toString(),
        affiliate_code: affiliateCode,
        items: JSON.stringify(itemsData),
        // Gift purchase data
        is_gift: isGift ? "true" : "false",
        gift_recipient_email: isGift ? giftRecipientEmail : "",
        gift_recipient_name: isGift ? giftRecipientName : "",
        gift_message: isGift ? giftMessage : "",
      },
      settings: {
        displayMode: "overlay",
        theme: "light",
        successUrl: `${window.location.origin}/success?orderId=${orderId}${isGift ? "&gift=true" : ""}`,
      },
    });

    // Reset processing state after a delay (Paddle overlay takes over)
    setTimeout(() => setIsProcessing(false), 2000);
  };

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  if (items.length === 0) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <motion.div
              className="glass-content-card p-12"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-4">
                <ShoppingBag className="w-8 h-8 text-(--us-body)/30" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-us-headline mb-2">
                Your cart is empty
              </h1>
              <p className="text-(--us-body)/60 mb-8">
                Add some products to your cart before checking out.
              </p>
              <Link href="/shop">
                <Button className="bg-us-primary hover:bg-purple-600 text-white font-bold px-8 py-6 rounded-full text-lg shadow-lg hover:shadow-xl transition-all duration-300 group">
                  Browse Products
                  <Zap className="w-5 h-5 ml-2" />
                </Button>
              </Link>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Back Link */}
          <Link
            href="/cart"
            className="inline-flex items-center text-(--us-body)/60 hover:text-us-primary mb-8 transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
            Back to Cart
          </Link>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* Order Summary */}
            <div className="lg:order-last">
              <div className="bg-white rounded-xl p-6 sticky top-28">
                {/* Mobile Collapsible Header */}
                <button
                  onClick={() => setOrderSummaryOpen(!orderSummaryOpen)}
                  className="w-full flex items-center justify-between lg:hidden mb-4"
                >
                  <h2 className="font-heading font-bold text-xl">
                    Order Summary ({items.length})
                  </h2>
                  {orderSummaryOpen ? (
                    <ChevronUp className="w-5 h-5 text-gray-500" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-gray-500" />
                  )}
                </button>

                {/* Desktop Header */}
                <h2 className="font-heading font-bold text-xl mb-6 hidden lg:block">
                  Order Summary
                </h2>

                {/* Collapsible Content on Mobile */}
                <div
                  className={`lg:block ${orderSummaryOpen ? "block" : "hidden"}`}
                >
                  {/* Items */}
                  <div className="space-y-4 mb-6">
                    {items.map((item) => (
                      <div key={item.product.id} className="flex gap-4">
                        <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                          <ShoppingBag className="w-5 h-5 text-gray-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-sm text-gray-900 truncate">
                            {item.product.name}
                          </h4>
                          <p className="text-xs text-gray-500">
                            {item.product.formatLabel}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold">
                            {formatPrice(item.product.price, currency)}
                          </span>
                          {item.product.originalPrice && (
                            <span className="block text-xs text-gray-400 line-through">
                              {formatPrice(
                                item.product.originalPrice,
                                currency
                              )}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Discount Code Input */}
                  <div className="mb-6 p-4 bg-gray-50 rounded-lg">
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
                              : `(${formatPrice(appliedDiscount.value, currency)} OFF)`}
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
                          placeholder="Enter code"
                          className="uppercase bg-white"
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

                  <Separator className="my-6" />

                  {/* Totals */}
                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Subtotal</span>
                      <span>{formatPrice(subtotal, currency)}</span>
                    </div>
                    {savings > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Product Discount</span>
                        <span>{formatPrice(savings * -1, currency)}</span>
                      </div>
                    )}
                    {volumeDiscountAmount > 0 && (
                      <div className="flex justify-between text-sm text-blue-600">
                        <span className="flex items-center gap-1">
                          📦 {volumeDiscount.tier?.label || "Volume Discount"} (
                          {volumeDiscount.discountPercent}%)
                        </span>
                        <span>
                          {formatPrice(volumeDiscountAmount * -1, currency)}
                        </span>
                      </div>
                    )}
                    {subscriberDiscount?.isSubscriber &&
                      subscriberDiscountAmount > 0 && (
                        <div className="flex justify-between text-sm text-purple-600">
                          <span className="flex items-center gap-1">
                            ⭐ Subscriber Discount (
                            {subscriberDiscount.discountPercent}%)
                          </span>
                          <span>
                            {formatPrice(
                              subscriberDiscountAmount * -1,
                              currency
                            )}
                          </span>
                        </div>
                      )}
                    {appliedDiscount && appliedDiscount.amount > 0 && (
                      <div className="flex justify-between text-sm text-green-600">
                        <span>Coupon ({appliedDiscount.code})</span>
                        <span>
                          {formatPrice(couponDiscountAmount * -1, currency)}
                        </span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-heading font-bold">Total</span>
                      <span className="font-heading font-bold text-xl">
                        {formatPrice(finalTotal, currency)}
                      </span>
                    </div>
                  </div>

                  {/* Trust Badges */}
                  <div className="mt-6 flex items-center justify-center gap-6 py-3 border-t border-b">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Shield className="w-4 h-4 text-green-600" />
                      <span>Secure Payment</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Zap className="w-4 h-4 text-[#F5A623]" />
                      <span>Instant Access</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Checkout Action */}
            <motion.div
              initial={shouldAnimate ? { opacity: 0, x: -20 } : undefined}
              animate={shouldAnimate ? { opacity: 1, x: 0 } : undefined}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="w-10 h-10 rounded-full bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-us-primary" />
                </div>
                <h1 className="font-heading text-3xl font-bold text-us-headline">
                  Secure Checkout
                </h1>
              </div>

              <div className="glass-content-card p-6 space-y-6">
                {/* Login Required Message - only show if not logged in */}
                {!user && (
                  <div className="border-b pb-6">
                    <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                      <div className="flex items-center gap-2 text-amber-800 mb-2">
                        <AlertCircle className="w-5 h-5" />
                        <span className="font-medium">Sign in Required</span>
                      </div>
                      <p className="text-sm text-amber-700 mb-3">
                        Please sign in to complete your purchase and access your
                        downloads.
                      </p>
                      <Link href="/login?redirect_url=/checkout">
                        <Button className="bg-us-primary hover:bg-purple-600 text-white">
                          Sign In to Continue
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                {/* Gift Purchase Option */}
                <div className="border-b pb-6">
                  <label className="flex items-center gap-3 cursor-pointer group">
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={isGift}
                        onChange={(e) => {
                          setIsGift(e.target.checked);
                          setGiftError("");
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-6 h-6 rounded-lg border-2 border-gray-300 peer-checked:border-purple-600 peer-checked:bg-purple-600 transition-all flex items-center justify-center">
                        <Gift
                          className={`w-4 h-4 ${isGift ? "text-white" : "text-gray-300"}`}
                        />
                      </div>
                    </div>
                    <div>
                      <span className="font-medium text-gray-900 group-hover:text-purple-600 transition-colors">
                        Send as a Gift
                      </span>
                      <p className="text-xs text-gray-500">
                        We&apos;ll send a gift code to your recipient
                      </p>
                    </div>
                  </label>

                  {/* Gift Recipient Form */}
                  {isGift && (
                    <div className="mt-4 p-4 bg-purple-50/50 rounded-xl border border-purple-100 space-y-4">
                      <div className="flex items-center gap-2 text-purple-600 mb-2">
                        <Heart className="w-4 h-4 fill-purple-400" />
                        <span className="text-sm font-medium">
                          Gift Details
                        </span>
                      </div>

                      <div>
                        <label className="text-sm text-gray-700 mb-1 block">
                          Recipient&apos;s Email *
                        </label>
                        <Input
                          type="email"
                          value={giftRecipientEmail}
                          onChange={(e) => {
                            setGiftRecipientEmail(e.target.value);
                            setGiftError("");
                          }}
                          placeholder="recipient@email.com"
                          className="bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-700 mb-1 block">
                          Recipient&apos;s Name (optional)
                        </label>
                        <Input
                          type="text"
                          value={giftRecipientName}
                          onChange={(e) => setGiftRecipientName(e.target.value)}
                          placeholder="Their name"
                          className="bg-white"
                        />
                      </div>

                      <div>
                        <label className="text-sm text-gray-700 mb-1 block">
                          Personal Message (optional)
                        </label>
                        <textarea
                          value={giftMessage}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          placeholder="Write a personal message..."
                          rows={3}
                          maxLength={500}
                          className="w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-400"
                        />
                        <p className="text-xs text-gray-400 mt-1 text-right">
                          {giftMessage.length}/500
                        </p>
                      </div>

                      {giftError && (
                        <p className="text-sm text-red-500 flex items-center gap-1">
                          <AlertCircle className="w-3 h-3" />
                          {giftError}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Paddle Payment UI */}
                <div className="text-center py-4">
                  <CreditCard className="w-12 h-12 text-us-primary mx-auto mb-4" />
                  <h2 className="font-heading font-bold text-lg mb-2">
                    Secure Payment with Paddle
                  </h2>
                  <p className="text-gray-600 text-sm mb-6">
                    Click below to complete your purchase securely. You will be
                    able to pay with credit card, PayPal, or other payment
                    methods.
                  </p>

                  {/* User Info */}
                  {user && (
                    <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                      <p className="text-sm text-gray-600 mb-1">Paying as:</p>
                      <p className="font-medium">
                        {user.emailAddresses[0]?.emailAddress}
                      </p>
                    </div>
                  )}

                  {/* Paddle Checkout Button */}
                  <Button
                    onClick={handlePaddleCheckout}
                    disabled={isProcessing}
                    className="w-full bg-us-primary hover:bg-purple-600 text-white font-bold py-4 text-lg disabled:opacity-50 transition-all duration-300"
                  >
                    {isProcessing ? (
                      <span className="flex items-center gap-2">
                        <svg
                          className="animate-spin h-5 w-5"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                            fill="none"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        Opening checkout...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2">
                        <Lock className="w-5 h-5" />
                        Pay ${finalTotal.toFixed(2)} Now
                      </span>
                    )}
                  </Button>

                  {/* Save Cart for Later */}
                  <div className="mt-4">
                    <button
                      onClick={handleSaveCart}
                      disabled={savingCart}
                      className="w-full flex items-center justify-center gap-2 text-sm text-gray-600 hover:text-us-primary transition-colors py-2"
                    >
                      {savingCart ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                      Save cart for later
                    </button>
                    {savedCartMessage && (
                      <p
                        className={`text-sm text-center mt-2 ${savedCartMessage.includes("failed") ? "text-red-500" : "text-green-600"}`}
                      >
                        {savedCartMessage}
                      </p>
                    )}
                  </div>
                </div>

                {/* What You Get */}
                <div className="border-t pt-6">
                  <h3 className="font-semibold text-sm mb-4">
                    After purchase you will get:
                  </h3>
                  <div className="space-y-2">
                    {[
                      "Instant download access",
                      "Lifetime updates",
                      "Email receipt & confirmation",
                      "Access from your account dashboard",
                    ].map((item, i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2 text-sm text-gray-600"
                      >
                        <Check className="w-4 h-4 text-green-500" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Terms */}
                <p className="text-center text-xs text-gray-500 pt-4 border-t">
                  By completing this purchase, you agree to our{" "}
                  <Link
                    href="/legal/terms"
                    className="text-us-primary hover:underline"
                  >
                    Terms of Service
                  </Link>{" "}
                  and{" "}
                  <Link
                    href="/legal/refund-policy"
                    className="text-us-primary hover:underline"
                  >
                    Refund Policy
                  </Link>
                </p>
              </div>

              {/* Payment Methods */}
              <div className="mt-6 text-center">
                <p className="text-xs text-gray-500 mb-3">
                  Accepted payment methods
                </p>
                <div className="flex justify-center gap-3">
                  <div className="bg-white rounded px-3 py-1.5 text-xs font-bold text-blue-600 shadow-sm">
                    VISA
                  </div>
                  <div className="bg-white rounded px-3 py-1.5 text-xs font-bold shadow-sm">
                    <span className="text-red-500">●</span>
                    <span className="text-yellow-500">●</span>
                  </div>
                  <div className="bg-white rounded px-3 py-1.5 text-xs font-bold text-blue-800 shadow-sm">
                    PayPal
                  </div>
                  <div className="bg-white rounded px-3 py-1.5 text-xs font-bold text-gray-800 shadow-sm">
                    Apple Pay
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
