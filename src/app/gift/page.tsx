"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useUser, SignInButton } from "@clerk/nextjs";
import { motion } from "motion/react";
import {
  Gift,
  Loader2,
  Check,
  AlertCircle,
  Download,
  Sparkles,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import Link from "next/link";
import Image from "next/image";

interface GiftInfo {
  fromName: string;
  message: string | null;
  productName: string;
  productImage: string | null;
}

interface RedemptionResult {
  success: boolean;
  product: {
    id: string;
    name: string;
    slug: string;
    image: string | null;
  };
  fromName: string;
  giftMessage: string | null;
}

function GiftRedeemContent() {
  const searchParams = useSearchParams();

  const { isLoaded, isSignedIn } = useUser();

  const [giftCode, setGiftCode] = useState(searchParams.get("code") || "");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [giftInfo, setGiftInfo] = useState<GiftInfo | null>(null);
  const [redemptionResult, setRedemptionResult] =
    useState<RedemptionResult | null>(null);
  const [error, setError] = useState("");

  // Check gift code on load if provided
  useEffect(() => {
    const code = searchParams.get("code");
    if (code) {
      checkGiftCode(code);
    }
  }, [searchParams]);

  const checkGiftCode = async (code: string) => {
    setChecking(true);
    setError("");
    setGiftInfo(null);

    try {
      const res = await fetch(
        `/api/gifts/redeem?code=${encodeURIComponent(code)}`
      );
      const data = await res.json();

      if (data.valid) {
        setGiftInfo(data.gift);
      } else {
        setError(data.error || "Invalid gift code");
      }
    } catch (err) {
      setError("Failed to check gift code!");
      console.error(err);
    } finally {
      setChecking(false);
    }
  };

  const handleCheckCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (giftCode.trim()) {
      checkGiftCode(giftCode.trim());
    }
  };

  const handleRedeem = async () => {
    if (!isSignedIn) return;

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/gifts/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ giftCode: giftCode.trim() }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setRedemptionResult(data);
      } else {
        setError(data.error || "Failed to redeem gift");
      }
    } catch (err) {
      setError("Failed to redeem gift!");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="pt-24 pb-20 min-h-screen bg-linear-to-br from-purple-50 via-white to-pink-50">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Success State */}
        {redemptionResult ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.1 }}
              className="w-24 h-24 rounded-full bg-linear-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-8 shadow-xl shadow-green-500/30"
            >
              <Check className="w-12 h-12 text-white" />
            </motion.div>

            <h1 className="font-heading text-3xl font-bold text-zh-headline mb-4">
              Gift Redeemed!
            </h1>

            <p className="text-gray-600 mb-8">
              {redemptionResult.fromName} sent you a gift, and it&apos;s now in
              your library!
            </p>

            {redemptionResult.giftMessage && (
              <div className="bg-white rounded-2xl p-6 mb-8 border border-gray-100 shadow-sm">
                <div className="flex items-center gap-2 text-pink-500 mb-3">
                  <Heart className="w-4 h-4 fill-pink-500" />
                  <span className="text-sm font-medium">Personal Message</span>
                </div>
                <p className="text-gray-700 italic">
                  &quot;{redemptionResult.giftMessage}&quot;
                </p>
              </div>
            )}

            {/* Product Card */}
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-lg mb-8">
              <div className="flex items-center gap-4">
                <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                  {redemptionResult.product.image ? (
                    <Image
                      src={redemptionResult.product.image}
                      alt={redemptionResult.product.name}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Gift className="w-8 h-8 text-gray-300" />
                    </div>
                  )}
                </div>
                <div className="text-left">
                  <h3 className="font-bold text-zh-headline">
                    {redemptionResult.product.name}
                  </h3>
                  <p className="text-sm text-gray-500">Added to your library</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button
                asChild
                className="bg-zh-primary hover:bg-purple-600 text-white font-bold px-8"
              >
                <Link href="/account">
                  <Download className="w-4 h-4 mr-2" />
                  Go to Downloads
                </Link>
              </Button>
              <Button variant="outline" asChild className="border-gray-200">
                <Link href="/shop">Continue Shopping</Link>
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            {/* Header */}
            <div className="text-center mb-10">
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-purple-600 to-purple-500 flex items-center justify-center mx-auto mb-6 shadow-lg shadow-purple-500/30">
                <Gift className="w-10 h-10 text-white" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-zh-headline mb-3">
                Redeem Your Gift
              </h1>
              <p className="text-gray-600">
                Someone special sent you a gift! Enter your code to claim it.
              </p>
            </div>

            {/* Gift Code Form */}
            <form onSubmit={handleCheckCode} className="mb-8">
              <div className="flex gap-3">
                <Input
                  type="text"
                  value={giftCode}
                  onChange={(e) => setGiftCode(e.target.value.toUpperCase())}
                  placeholder="GIFT-XXXXXXXX"
                  className="font-mono text-center text-lg tracking-wider h-14"
                  disabled={checking || loading}
                />
                <Button
                  type="submit"
                  disabled={!giftCode.trim() || checking}
                  className="bg-purple-600 hover:bg-zh-primary px-8 h-14"
                >
                  {checking ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    "Check"
                  )}
                </Button>
              </div>
            </form>

            {/* Error */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-red-700">{error}</p>
              </div>
            )}

            {/* Gift Preview */}
            {giftInfo && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-lg overflow-hidden"
              >
                <div className="bg-linear-to-r from-purple-500 to-pink-500 p-6 text-white text-center">
                  <Sparkles className="w-8 h-8 mx-auto mb-2" />
                  <p className="text-sm opacity-90">A gift from</p>
                  <p className="text-xl font-bold">{giftInfo.fromName}</p>
                </div>

                <div className="p-6">
                  {/* Product Info */}
                  <div className="flex items-center gap-4 mb-6">
                    <div className="relative w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                      {giftInfo.productImage ? (
                        <Image
                          src={giftInfo.productImage}
                          alt={giftInfo.productName}
                          fill
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Gift className="w-6 h-6 text-gray-300" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-zh-headline">
                        {giftInfo.productName}
                      </h3>
                      <p className="text-sm text-gray-500">Digital Product</p>
                    </div>
                  </div>

                  {/* Message */}
                  {giftInfo.message && (
                    <div className="bg-purple-50 rounded-xl p-4 mb-6">
                      <div className="flex items-center gap-2 text-purple-600 mb-2">
                        <Heart className="w-4 h-4 fill-purple-500" />
                        <span className="text-sm font-medium">Message</span>
                      </div>
                      <p className="text-gray-700 italic">
                        &quot;{giftInfo.message}&quot;
                      </p>
                    </div>
                  )}

                  {/* Redeem Button */}
                  {isLoaded &&
                    (isSignedIn ? (
                      <Button
                        onClick={handleRedeem}
                        disabled={loading}
                        className="w-full bg-linear-to-r from-zh-primary to-[#FF6B6B] hover:from-purple-600 hover:to-purple-500 text-white font-bold py-6 text-lg"
                      >
                        {loading ? (
                          <>
                            <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            Redeeming...
                          </>
                        ) : (
                          <>
                            <Gift className="w-5 h-5 mr-2" />
                            Redeem Gift
                          </>
                        )}
                      </Button>
                    ) : (
                      <div className="text-center">
                        <p className="text-gray-600 mb-4">
                          Sign in to redeem your gift
                        </p>
                        <SignInButton mode="modal">
                          <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold px-8 py-6">
                            Sign In to Redeem
                          </Button>
                        </SignInButton>
                      </div>
                    ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </div>
    </main>
  );
}

export default function GiftRedeemPage() {
  return (
    <>
      <Header />
      <Suspense
        fallback={
          <main className="pt-24 pb-20 min-h-screen flex items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-purple-600" />
          </main>
        }
      >
        <GiftRedeemContent />
      </Suspense>
      <Footer />
    </>
  );
}
