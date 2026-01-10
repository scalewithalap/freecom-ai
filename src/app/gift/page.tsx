"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useUser, SignInButton } from "@clerk/nextjs";
import { motion, useReducedMotion } from "motion/react";
import {
  Gift,
  Loader2,
  Check,
  AlertCircle,
  Download,
  Sparkles,
  Heart,
  Unlock,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { InternalHeroSection } from "@/components/layout/InternalHeroSection";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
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

// Vault / Preview Items
const vaultItems = [
  { name: "Pro Bundle 2024", price: "$99", image: "/bundle-mockup.png" }, // Placeholder
  { name: "AI Starter Kit", price: "$49", image: "/ai-kit.png" },
  { name: "Creator OS", price: "$129", image: "/os-mockup.png" },
];

function GiftRedeemContent() {
  const searchParams = useSearchParams();
  const { isLoaded, isSignedIn } = useUser();
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  const [giftCode, setGiftCode] = useState(searchParams.get("code") || "");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [giftInfo, setGiftInfo] = useState<GiftInfo | null>(null);
  const [redemptionResult, setRedemptionResult] =
    useState<RedemptionResult | null>(null);
  const [error, setError] = useState("");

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
    <>
      <main className="pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />

        <InternalHeroSection
          badge={{ icon: Gift, text: "Redeem Gift" }}
          title="Give the Gift of"
          gradientTitle="Velocity"
          description="Redeem your code below to unlock premium access to high-performance tools and resources."
          floatingElements={[
            {
              content: <Gift className="w-14 h-14 text-pink-500/30" />,
              position: "top-20 left-[15%]",
              delay: 0,
            },
            {
              content: <Heart className="w-10 h-10 text-red-500/30" />,
              position: "bottom-32 right-[10%]",
              delay: 1,
            },
            {
              content: <Sparkles className="w-12 h-12 text-yellow-500/30" />,
              position: "top-40 right-[20%]",
              delay: 0.5,
            },
          ]}
        />

        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto pb-20 space-y-24">
          <div className="max-w-2xl mx-auto px-4 w-full">
            {/* Success State */}
            {redemptionResult ? (
              <motion.div
                initial={
                  shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined
                }
                animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
                className="glass-content-card p-8 text-center"
              >
                <div className="w-24 h-24 rounded-full bg-linear-to-br from-green-400 to-emerald-500 flex items-center justify-center mx-auto mb-8 shadow-xl shadow-green-500/30">
                  <Check className="w-12 h-12 text-white" />
                </div>
                <h2 className="font-heading text-3xl font-bold text-zh-headline mb-4">
                  Gift Redeemed!
                </h2>
                <p className="text-gray-600 mb-8 max-w-md mx-auto">
                  <span className="font-semibold text-zh-headline">
                    {redemptionResult.fromName}
                  </span>{" "}
                  sent you a gift, and it&apos;s now in your library!
                </p>
                {/* ... (Existing Success UI) ... */}
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Button
                    asChild
                    size="lg"
                    className="bg-zh-primary hover:bg-zh-primary-hover text-white font-bold px-8 shadow-lg"
                  >
                    <Link href="/account">
                      <Download className="w-4 h-4 mr-2" />
                      Go to Library
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    asChild
                    size="lg"
                    className="border-gray-200"
                  >
                    <Link href="/shop">Continue Shopping</Link>
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
                animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
                className="glass-content-card p-8 lg:p-12 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/5 rounded-full blur-3xl -z-10" />
                <div className="text-center mb-10">
                  <h2 className="font-heading text-2xl font-bold text-zh-headline mb-2">
                    Have a Code?
                  </h2>
                  <p className="text-gray-500">
                    Enter your redemption code below to claim your gift.
                  </p>
                </div>

                <form onSubmit={handleCheckCode} className="mb-8 relative z-10">
                  <div className="flex gap-3">
                    <Input
                      type="text"
                      value={giftCode}
                      onChange={(e) =>
                        setGiftCode(e.target.value.toUpperCase())
                      }
                      placeholder="GIFT-XXXX-XXXX"
                      className="font-mono text-center text-lg tracking-wider h-14 bg-white border-gray-200 focus-visible:ring-zh-primary shadow-sm"
                      disabled={checking || loading}
                    />
                    <Button
                      type="submit"
                      disabled={!giftCode.trim() || checking}
                      className="bg-zh-primary hover:bg-zh-primary-hover h-14 px-8 font-bold text-white shadow-lg shadow-zh-primary/20 transition-all rounded-xl"
                    >
                      {checking ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        "Check"
                      )}
                    </Button>
                  </div>
                </form>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-red-50 border border-red-100 rounded-xl p-4 mb-6 flex items-center gap-3 text-red-700 font-medium"
                  >
                    <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
                    {error}
                  </motion.div>
                )}

                {/* Gift Preview (Existing Logic maintained) */}
                {/* ... Insert GiftInfo display logic here as in previous version ... */}
                {giftInfo && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden mt-6"
                  >
                    <div className="bg-linear-to-r from-zh-primary to-purple-600 p-6 text-white text-center relative overflow-hidden">
                      <Sparkles className="w-8 h-8 mx-auto mb-2 relative z-10 opacity-80" />
                      <p className="text-sm opacity-90 relative z-10 font-medium tracking-wide uppercase">
                        A gift from
                      </p>
                      <p className="text-2xl font-bold relative z-10">
                        {giftInfo.fromName}
                      </p>
                      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 mix-blend-overlay"></div>
                    </div>
                    <div className="p-8">
                      <div className="flex items-center gap-4 mb-8">
                        <div className="relative w-20 h-20 rounded-xl overflow-hidden bg-gray-100 shrink-0 shadow-sm border border-gray-100">
                          {giftInfo.productImage ? (
                            <Image
                              src={giftInfo.productImage}
                              alt={giftInfo.productName}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Gift className="w-8 h-8 text-gray-300" />
                            </div>
                          )}
                        </div>
                        <div>
                          <h3 className="font-bold text-zh-headline text-lg mb-1 leading-tight">
                            {giftInfo.productName}
                          </h3>
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            Digital Product
                          </span>
                        </div>
                      </div>
                      {giftInfo.message && (
                        <div className="bg-purple-50/50 rounded-xl p-5 mb-8 border border-purple-100">
                          <div className="flex items-center gap-2 text-purple-600 mb-2">
                            <Heart className="w-4 h-4 fill-purple-500" />
                            <span className="text-sm font-bold">Message</span>
                          </div>
                          <p className="text-gray-700 italic leading-relaxed">
                            &quot;{giftInfo.message}&quot;
                          </p>
                        </div>
                      )}
                      {isLoaded &&
                        (isSignedIn ? (
                          <Button
                            onClick={handleRedeem}
                            disabled={loading}
                            className="w-full bg-zh-primary hover:bg-zh-primary-hover text-white font-bold py-6 text-lg rounded-xl"
                          >
                            {loading ? (
                              <Loader2 className="w-5 h-5 animate-spin mr-2" />
                            ) : (
                              "Redeem Gift Now"
                            )}
                          </Button>
                        ) : (
                          <div className="text-center bg-gray-50 rounded-xl p-6 border border-gray-100">
                            <SignInButton mode="modal">
                              <Button className="bg-zh-primary text-white font-bold w-full rounded-xl">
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

          {/* How It Works (New Insight) */}
          <section className="max-w-4xl mx-auto text-center px-4">
            <div className="grid md:grid-cols-3 gap-8">
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center mb-6">
                  <Unlock className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-lg mb-2 text-zh-headline">
                  1. Unlock Access
                </h3>
                <p className="text-gray-500">
                  Enter your unique code to instantly verify your gift.
                </p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-purple-50 text-purple-500 rounded-2xl flex items-center justify-center mb-6">
                  <Download className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-lg mb-2 text-zh-headline">
                  2. Download
                </h3>
                <p className="text-gray-500">
                  Get immediate access to your files or credits in your library.
                </p>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 bg-pink-50 text-pink-500 rounded-2xl flex items-center justify-center mb-6">
                  <Rocket className="w-8 h-8" />
                </div>
                <h3 className="font-bold text-lg mb-2 text-zh-headline">
                  3. Accelerate
                </h3>
                <p className="text-gray-500">
                  Use your new tools to ship faster and build better.
                </p>
              </div>
            </div>
          </section>

          {/* The Vault / Preview (New Insight) */}
          <section className="max-w-5xl mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-heading font-bold text-zh-headline">
                Popular Redeemed Items
              </h2>
              <p className="text-gray-600">See what others are unlocking.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8 opacity-60 pointer-events-none select-none">
              {/* These are static placeholders/faded to show "what's possible" without confusing user into clicking */}
              {vaultItems.map((item, idx) => (
                <div key={idx} className="glass-content-card overflow-hidden">
                  <div className="h-40 bg-gray-200 w-full relative"></div>
                  <div className="p-6">
                    <h4 className="font-bold text-lg mb-1">{item.name}</h4>
                    <span className="text-purple-600 font-bold">
                      {item.price}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="text-center mt-6">
              <Link
                href="/shop"
                className="text-zh-primary font-bold hover:underline inline-flex items-center"
              >
                Browse All Products <ArrowRight className="w-4 h-4 ml-1" />
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

function Rocket(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z" />
      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z" />
      <path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0" />
      <path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5" />
    </svg>
  );
}

export default function GiftRedeemPage() {
  return (
    <>
      <Header />
      <Suspense
        fallback={
          <main className="pb-20 min-h-screen flex items-center justify-center bg-white">
            <Loader2 className="w-10 h-10 animate-spin text-zh-primary" />
          </main>
        }
      >
        <GiftRedeemContent />
      </Suspense>
      <Footer />
    </>
  );
}
