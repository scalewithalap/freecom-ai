"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import {
  ShoppingCart,
  Download,
  Shield,
  RefreshCw,
  Loader2,
  CircleCheckBig,
  Headphones,
  Award,
  Zap,
  Package,
  Heart,
  Check,
  Star,
  Gift,
  Sparkles,
  Crown,
  Lock,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useCartStore } from "@/lib/store/cart-store";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { useRecentlyViewedStore } from "@/lib/store/recently-viewed-store";
import { TestimonialsSection } from "@/components/reviews/TestimonialsSection";
import { Review } from "@/components/reviews/ReviewCard";
import { ShareButtons } from "@/components/products/ShareButtons";
import { ImageGallery } from "@/components/products/ImageGallery";
import { sanitizeRichContent } from "@/lib/sanitize";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";
import { useSubscriptionOptional } from "@/lib/subscription/subscription-context";

// Bundle type
interface BundleProduct {
  id: string;
  name: string;
  slug: string;
  price: number;
  original_price?: number;
  image_url?: string;
  format_label?: string;
  short_description?: string;
}

interface Bundle {
  id: string;
  slug: string;
  name: string;
  description: string;
  short_description?: string;
  price: number;
  image_url?: string;
  gallery_images?: string[];
  video_url?: string;
  paddle_price_id: string;
  featured: boolean;
  is_subscriber_exclusive: boolean;
  bonus_content?: string[] | string;
  products: BundleProduct[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
  faq?: { question: string; answer: string }[];
}

// Save for Later button component
function SaveForLaterButton({ bundleId }: { bundleId: string }) {
  const { isSaved, toggleItem } = useWishlistStore();
  const saved = isSaved(bundleId);

  return (
    <Button
      onClick={() => toggleItem(bundleId)}
      variant="outline"
      className={`w-full py-4 text-base font-semibold border-2 transition-all ${
        saved
          ? "border-[#CB0000] text-[#CB0000] bg-red-50 hover:bg-red-100"
          : "border-gray-300 text-gray-600 hover:border-[#CB0000] hover:text-[#CB0000]"
      }`}
    >
      <Heart className={`w-5 h-5 mr-2 ${saved ? "fill-[#CB0000]" : ""}`} />
      {saved ? "Saved to Wishlist" : "Save for Later"}
    </Button>
  );
}

// Sticky Add to Cart for desktop
function StickyBundleAddToCart({
  bundle,
  isLocked = false,
}: {
  bundle: Bundle;
  isLocked?: boolean;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const { addItem, isInCart } = useCartStore();
  const inCart = isInCart(bundle.id);

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 600);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleAddToCart = () => {
    addItem({
      id: bundle.id,
      slug: bundle.slug,
      name: bundle.name,
      description: bundle.description || "",
      shortDescription: bundle.short_description || "",
      price: bundle.price,
      originalPrice: bundle.total_value,
      paddlePriceId: bundle.paddle_price_id || "",
      category: "bundle",
      categoryLabel: "Bundle",
      format: "bundle",
      formatLabel: "Bundle",
      image: bundle.image_url || "/products/default.png",
      featured: bundle.featured,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: bundle.products.map((p) => p.name),
      faq: [],
      downloadUrl: "",
    });
  };

  if (!isVisible) return null;

  return (
    <div className="hidden lg:block fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-md z-50">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
              {bundle.image_url ? (
                <Image
                  src={bundle.image_url}
                  alt={bundle.name}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <Package className="w-6 h-6 text-gray-400" />
                </div>
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-heading font-bold text-[#070707] truncate text-sm">
                {bundle.name}
              </h3>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>Bundle</span>
                <span>•</span>
                <span>{bundle.product_count} Products</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <div className="flex items-center gap-2">
              <span className="font-heading font-bold text-xl text-[#CB0000]">
                ${bundle.price}
              </span>
              <span className="text-sm text-gray-400 line-through">
                ${bundle.total_value}
              </span>
              <span className="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded">
                Save {bundle.savings_percent}%
              </span>
            </div>
            {isLocked ? (
              <Link href="/pricing">
                <Button className="px-6 font-bold bg-purple-600 hover:bg-purple-700 text-white">
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade to Premium
                </Button>
              </Link>
            ) : (
              <Button
                onClick={handleAddToCart}
                className={`px-6 font-bold ${
                  inCart
                    ? "bg-green-600 hover:bg-green-700 text-white"
                    : "bg-[#CB0000] hover:bg-[#6900FF] text-white"
                }`}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                {inCart ? "In Cart" : "Add Bundle to Cart"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function BundleDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewStats, setReviewStats] = useState<{
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
      5: number;
      4: number;
      3: number;
      2: number;
      1: number;
    };
  } | null>(null);
  const [relatedBundles, setRelatedBundles] = useState<Bundle[]>([]);
  const { addItem, isInCart } = useCartStore();
  const addRecentlyViewed = useRecentlyViewedStore((state) => state.addItem);
  const subscription = useSubscriptionOptional();
  const isSubscriber = subscription?.isSubscriber ?? false;

  useEffect(() => {
    async function fetchBundle() {
      try {
        // Fetch all bundles and find by slug
        const res = await fetch("/api/bundles");
        if (res.ok) {
          const data = await res.json();
          const foundBundle = data.bundles?.find(
            (b: Bundle) => b.slug === slug
          );
          if (foundBundle) {
            setBundle(foundBundle);
            // Track recently viewed
            addRecentlyViewed({
              id: foundBundle.id,
              slug: foundBundle.slug,
              name: foundBundle.name,
              image: foundBundle.image_url || undefined,
              price: foundBundle.price,
              originalPrice: foundBundle.total_value,
              type: "bundle",
            });

            // Set related bundles (other bundles excluding current one)
            const otherBundles =
              data.bundles
                ?.filter(
                  (b: Bundle) => b.slug !== slug && b.id !== foundBundle.id
                )
                .slice(0, 4) || [];
            setRelatedBundles(otherBundles);

            // Fetch reviews for all products in the bundle
            if (foundBundle.products && foundBundle.products.length > 0) {
              const productIds = foundBundle.products
                .map((p: BundleProduct) => p.id)
                .join(",");
              try {
                const reviewRes = await fetch(
                  `/api/reviews?productIds=${productIds}&limit=20`
                );
                if (reviewRes.ok) {
                  const reviewData = await reviewRes.json();
                  setReviews(reviewData.reviews || []);
                  if (reviewData.stats) {
                    setReviewStats(reviewData.stats);
                  }
                }
              } catch (reviewError) {
                console.error("Error fetching reviews:", reviewError);
              }
            }
          } else {
            // Redirect to bundles page for inactive or non-existent bundles
            router.replace("/bundles");
            return;
          }
        } else {
          // Redirect to bundles page for inactive or non-existent bundles
          router.replace("/bundles");
          return;
        }
      } catch (error) {
        console.error("Error fetching bundle:", error);
        // Redirect to bundles page for errors
        router.replace("/bundles");
        return;
      } finally {
        setLoading(false);
      }
    }

    fetchBundle();
  }, [slug, addRecentlyViewed, router]);

  const handleAddToCart = () => {
    if (!bundle) return;
    addItem({
      id: bundle.id,
      slug: bundle.slug,
      name: bundle.name,
      description: bundle.description || "",
      shortDescription: bundle.short_description || "",
      price: bundle.price,
      originalPrice: bundle.total_value,
      paddlePriceId: bundle.paddle_price_id || "",
      category: "bundle",
      categoryLabel: "Bundle",
      format: "bundle",
      formatLabel: "Bundle",
      image: bundle.image_url || "/products/default.png",
      featured: bundle.featured,
      bestseller: false,
      specs: [],
      features: [],
      whatYouGet: bundle.products.map((p) => p.name),
      faq: [],
      downloadUrl: "",
    });
  };

  const handlePurchaseNow = () => {
    handleAddToCart();
    router.push("/checkout");
  };

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <Loader2 className="w-10 h-10 animate-spin text-[#CB0000] mx-auto mb-4" />
              <p className="text-[#1a1a1a]/60">Loading bundle...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!bundle) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center">
            <motion.div
              className="glass-content-card p-12 max-w-md"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="glass-content-card p-12 max-w-md mx-auto">
                <div className="w-24 h-24 rounded-full bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 flex items-center justify-center mx-auto mb-6">
                  <Package className="w-12 h-12 text-[#1a1a1a]/30" />
                </div>
                <h1 className="font-heading text-3xl font-bold text-[#070707] mb-4">
                  Bundle not found!
                </h1>
                <p className="text-[#1a1a1a]/60 mb-8">
                  The bundle you're looking for doesn't exist or has been
                  removed.
                </p>
                <Link href="/bundles">
                  <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold rounded-full px-8">
                    Browse All Bundles
                  </Button>
                </Link>
              </div>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const inCart = isInCart(bundle.id);
  const isLocked = bundle.is_subscriber_exclusive && !isSubscriber;

  return (
    <>
      <Header />
      <StickyBundleAddToCart bundle={bundle} isLocked={isLocked} />
      <main className="pt-20 pb-20 glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-2 gap-10">
            {/* Left Column - Bundle Image Gallery */}
            <div className="lg:sticky lg:top-24 lg:self-start">
              <ImageGallery
                images={[
                  bundle.image_url || "/products/default.png",
                  ...(bundle.gallery_images || []),
                ].filter((img) => img && img !== "/products/default.png")}
                productName={bundle.name}
                videoUrl={bundle.video_url}
              />

              {/* Savings Badge */}
              {bundle.savings_percent > 0 && (
                <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
                  <span className="text-green-700 font-semibold">
                    🎉 Save {bundle.savings_percent}% with this bundle!
                  </span>
                  <span className="bg-green-600 text-white text-sm font-bold px-3 py-1 rounded-full">
                    ${bundle.savings} OFF
                  </span>
                </div>
              )}
            </div>

            {/* Right Column - Bundle Info */}
            <div className="space-y-4 mt-2">
              {/* Rating */}
              <div className="flex items-center gap-2">
                <div className="flex text-yellow-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-5 h-5 ${
                        reviewStats &&
                        star <= Math.round(reviewStats.averageRating)
                          ? "fill-current"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-gray-600 text-sm">
                  {reviewStats
                    ? `${reviewStats.averageRating.toFixed(1)} (${reviewStats.totalReviews} reviews)`
                    : "No reviews yet"}
                </span>
              </div>

              {/* Badges */}
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-[#6900FF] text-white border-0 font-semibold">
                  <Gift className="w-3 h-3 mr-1" />
                  Bundle Deal
                </Badge>
                {bundle.featured && (
                  <Badge className="bg-[#F5A623] text-white border-0 font-semibold">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Featured
                  </Badge>
                )}
                {bundle.is_subscriber_exclusive && (
                  <Badge className="bg-purple-600 text-white border-0 font-semibold">
                    <Crown className="w-3 h-3 mr-1" />
                    Premium
                  </Badge>
                )}
                <Badge className="bg-green-600 text-white border-0 font-semibold">
                  {bundle.product_count} Products
                </Badge>
              </div>

              {/* Title */}
              <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707]">
                {bundle.name}
              </h1>

              {/* Short Description */}
              {bundle.short_description && (
                <p className="text-lg text-gray-600">
                  {bundle.short_description}
                </p>
              )}

              {/* Pricing */}
              <div className="bg-white rounded-xl p-5 border border-gray-200 space-y-3">
                <div className="flex items-end justify-between">
                  <div className="flex items-end gap-3">
                    <span className="font-heading text-4xl font-bold text-[#CB0000]">
                      ${bundle.price}
                    </span>
                    <span className="text-xl text-gray-400 line-through mb-1">
                      ${bundle.total_value}
                    </span>
                  </div>
                  <Badge className="bg-green-100 text-green-700 border-green-200 text-lg font-bold px-3 py-1">
                    Save ${bundle.savings}
                  </Badge>
                </div>
                <p className="text-sm text-gray-500">
                  Total value ${bundle.total_value} • You save{" "}
                  {bundle.savings_percent}%
                </p>
              </div>

              {/* Included Products */}
              <div className="bg-white rounded-xl p-5 border border-gray-200">
                <h3 className="font-heading font-bold text-lg text-[#070707] mb-4 flex items-center gap-2">
                  <Package className="w-5 h-5 text-[#6900FF]" />
                  What's Included ({bundle.product_count} products)
                </h3>
                <div className="space-y-3">
                  {bundle.products.map((product) => (
                    <Link
                      key={product.id}
                      href={`/product/${product.slug}`}
                      className="flex items-center gap-4 p-3 rounded-lg border border-gray-100 hover:border-[#6900FF] hover:bg-purple-50/30 transition-all group"
                    >
                      <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                        {product.image_url ? (
                          <Image
                            src={product.image_url}
                            alt={product.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <Package className="w-6 h-6 text-gray-300" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-[#070707] group-hover:text-[#6900FF] transition-colors truncate">
                          {product.name}
                        </h4>
                        <p className="text-sm text-gray-500 truncate">
                          {product.short_description || product.format_label}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-gray-400 line-through text-sm">
                          ${product.original_price || product.price}
                        </span>
                        <div className="flex items-center gap-1 text-green-600 text-sm font-medium">
                          <Check className="w-4 h-4" />
                          Included
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Bonus Content */}
              {bundle.bonus_content &&
                (() => {
                  // Handle both string and array formats
                  let bonusItems: string[] = [];
                  if (Array.isArray(bundle.bonus_content)) {
                    bonusItems = bundle.bonus_content;
                  } else if (
                    typeof bundle.bonus_content === "string" &&
                    bundle.bonus_content.trim()
                  ) {
                    // If it's a string, split by comma or newline
                    bonusItems = bundle.bonus_content
                      .split(/[,\n]/)
                      .map((s: string) => s.trim())
                      .filter((s: string) => s);
                  }

                  if (bonusItems.length === 0) return null;

                  return (
                    <div className="bg-linear-to-br from-purple-50 to-indigo-50 rounded-xl p-5 border border-purple-200">
                      <h3 className="font-heading font-bold text-lg text-[#6900FF] mb-3 flex items-center gap-2">
                        <Sparkles className="w-5 h-5" />
                        Exclusive Bonus Content
                      </h3>
                      <ul className="space-y-2">
                        {bonusItems.map((bonus, index) => (
                          <li
                            key={index}
                            className="flex items-center gap-2 text-gray-700"
                          >
                            <Check className="w-4 h-4 text-[#6900FF] shrink-0" />
                            {bonus}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}

              {/* Add to Cart Buttons */}
              {bundle.is_subscriber_exclusive && !isSubscriber ? (
                <div className="space-y-3 pt-2">
                  <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-4 text-center">
                    <Lock className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                    <p className="font-semibold text-purple-800 mb-1">
                      Premium Bundle
                    </p>
                    <p className="text-sm text-purple-600 mb-3">
                      This bundle is exclusive to premium subscribers
                    </p>
                    <Link href="/pricing">
                      <Button className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-6 text-lg">
                        <Crown className="w-5 h-5 mr-2" />
                        Upgrade to Premium
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <Button
                    onClick={handleAddToCart}
                    size="lg"
                    variant="outline"
                    className={`py-6 text-lg font-bold border-2 transition-all ${
                      inCart
                        ? "border-black text-black hover:bg-black hover:text-white"
                        : "border-black hover:border-[#CB0000] hover:text-white hover:bg-[#CB0000]"
                    }`}
                  >
                    <ShoppingCart className="w-5 h-5" />
                    {inCart ? "Already in Cart" : "Add to Cart"}
                  </Button>
                  <Button
                    onClick={handlePurchaseNow}
                    size="lg"
                    className="py-6 text-lg font-bold bg-[#CB0000] border-2 border-[#CB0000] hover:border-black hover:text-white hover:bg-black"
                  >
                    <CircleCheckBig className="w-5 h-5" />
                    Purchase Now
                  </Button>
                </div>
              )}

              {/* Save for Later */}
              <SaveForLaterButton bundleId={bundle.id} />

              {/* Social Sharing */}
              <div className="pt-4">
                <ShareButtons
                  title={bundle.name}
                  description={
                    bundle.short_description ||
                    `Save ${bundle.savings_percent}% on this bundle!`
                  }
                />
              </div>

              {/* Trust Indicators */}
              <div className="grid grid-cols-3 gap-3 pt-4">
                <div className="group relative overflow-hidden bg-linear-to-br from-green-50 to-emerald-100 rounded-xl p-4 border border-green-200 hover:border-green-400 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <div className="absolute inset-0 bg-linear-to-br from-green-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-green-200 rounded-lg flex items-center justify-center shrink-0">
                      <Download className="w-7 h-7 text-green-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-green-800 block">
                        Instant Access
                      </span>
                      <span className="text-xs text-green-600">
                        All products.
                      </span>
                    </div>
                  </div>
                </div>
                <div className="group relative overflow-hidden bg-linear-to-br from-blue-50 to-indigo-100 rounded-xl p-4 border border-blue-200 hover:border-blue-400 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <div className="absolute inset-0 bg-linear-to-br from-blue-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-200 rounded-lg flex items-center justify-center shrink-0">
                      <Shield className="w-7 h-7 text-blue-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-blue-800 block">
                        Secure Checkout
                      </span>
                      <span className="text-xs text-blue-600">
                        256-bit encryption.
                      </span>
                    </div>
                  </div>
                </div>
                <div className="group relative overflow-hidden bg-linear-to-br from-purple-50 to-violet-100 rounded-xl p-4 border border-purple-200 hover:border-purple-400 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <div className="absolute inset-0 bg-linear-to-br from-purple-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-200 rounded-lg flex items-center justify-center shrink-0">
                      <RefreshCw className="w-7 h-7 text-purple-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-purple-800 block">
                        Lifetime Updates
                      </span>
                      <span className="text-xs text-purple-600">
                        Free forever.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-1">
                <div className="group relative overflow-hidden bg-linear-to-br from-amber-50 to-orange-100 rounded-xl p-4 border border-amber-200 hover:border-amber-400 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <div className="absolute inset-0 bg-linear-to-br from-amber-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-amber-200 rounded-lg flex items-center justify-center shrink-0">
                      <Headphones className="w-7 h-7 text-amber-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-amber-800 block">
                        24/7 Support
                      </span>
                      <span className="text-xs text-amber-600">
                        Always here to help.
                      </span>
                    </div>
                  </div>
                </div>
                <div className="group relative overflow-hidden bg-linear-to-br from-rose-50 to-pink-100 rounded-xl p-4 border border-rose-200 hover:border-rose-400 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <div className="absolute inset-0 bg-linear-to-br from-rose-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-rose-200 rounded-lg flex items-center justify-center shrink-0">
                      <Award className="w-7 h-7 text-rose-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-rose-800 block">
                        Premium Quality
                      </span>
                      <span className="text-xs text-rose-600">
                        Expert-crafted files.
                      </span>
                    </div>
                  </div>
                </div>
                <div className="group relative overflow-hidden bg-linear-to-br from-cyan-50 to-teal-100 rounded-xl p-4 border border-cyan-200 hover:border-cyan-400 transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
                  <div className="absolute inset-0 bg-linear-to-br from-cyan-400/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-cyan-200 rounded-lg flex items-center justify-center shrink-0">
                      <Zap className="w-7 h-7 text-cyan-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div>
                      <span className="text-sm font-bold text-cyan-800 block">
                        Best Value
                      </span>
                      <span className="text-xs text-cyan-600">
                        Huge savings.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Overview Section */}
          {bundle.description && (
            <div className="mt-10">
              <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 overflow-hidden">
                <h2 className="font-heading text-2xl font-bold text-[#070707] mb-6 flex items-center gap-3">
                  <span className="w-2 h-8 bg-linear-to-b from-[#070707] to-[#6900FF] rounded-full" />
                  Bundle Overview
                </h2>
                <div
                  className="prose prose-lg max-w-none text-gray-700 leading-relaxed overflow-hidden wrap-break-word
                    [&_h1]:font-heading [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-[#070707] [&_h1]:mb-4
                    [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-[#070707] [&_h2]:mb-3
                    [&_h3]:font-heading [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#070707] [&_h3]:mb-2
                    [&_p]:mb-4 [&_p]:leading-relaxed [&_p]:wrap-break-word
                    [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                    [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                    [&_li]:mb-2
                    [&_a]:text-[#6900FF] [&_a]:underline [&_a]:hover:text-[#CB0000] [&_a]:break-all
                    [&_strong]:font-bold [&_strong]:text-[#070707]"
                  dangerouslySetInnerHTML={{
                    __html: sanitizeRichContent(bundle.description),
                  }}
                />
              </div>
            </div>
          )}

          {/* Customer Reviews Section */}
          {(reviews.length > 0 || reviewStats) && (
            <TestimonialsSection
              reviews={reviews}
              stats={reviewStats}
              showProductName={true}
            />
          )}

          {/* FAQ Section */}
          {bundle.faq && bundle.faq.length > 0 && (
            <div className="mt-10 bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <h2 className="font-heading text-2xl font-bold text-[#070707] mb-6 flex items-center gap-3">
                <span className="w-2 h-8 bg-linear-to-b from-[#070707] to-[#6900FF] rounded-full" />
                Frequently Asked Questions
              </h2>
              <Accordion
                type="single"
                collapsible
                defaultValue="item-0"
                className="space-y-4"
              >
                {bundle.faq.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`item-${index}`}
                    className="border border-gray-200 rounded-lg overflow-hidden"
                  >
                    <AccordionTrigger className="px-6 py-4 hover:bg-gray-50 text-left font-semibold text-[#070707]">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="px-6 pb-4 text-gray-600">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}

          {/* You Might Also Like Section */}
          {relatedBundles.length > 0 && (
            <div className="mt-10">
              <h2 className="font-heading text-2xl font-bold text-[#070707] mb-6 flex items-center gap-3">
                <span className="w-2 h-8 bg-linear-to-b from-[#070707] to-[#6900FF] rounded-full" />
                You Might Also Like
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {relatedBundles.map((relatedBundle) => (
                  <Link
                    key={relatedBundle.id}
                    href={`/bundles/${relatedBundle.slug}`}
                    className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                  >
                    {/* Image */}
                    <div className="relative aspect-16/10 bg-gray-100 overflow-hidden">
                      {relatedBundle.featured && (
                        <div className="absolute top-3 left-3 z-10">
                          <span className="bg-[#F5A623] text-white text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1">
                            <Star className="w-3 h-3 fill-current" />
                            Featured
                          </span>
                        </div>
                      )}
                      <div className="absolute top-3 right-3 z-10">
                        <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                          Save {relatedBundle.savings_percent}%
                        </span>
                      </div>
                      {relatedBundle.image_url ? (
                        <Image
                          src={relatedBundle.image_url}
                          alt={relatedBundle.name}
                          fill
                          sizes="(max-width: 768px) 100vw, 25vw"
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Package className="w-12 h-12 text-gray-300" />
                        </div>
                      )}
                    </div>
                    {/* Content */}
                    <div className="p-4">
                      <h3 className="font-heading font-bold text-[#070707] mb-1 line-clamp-1 group-hover:text-[#CB0000] transition-colors">
                        {relatedBundle.name}
                      </h3>
                      <p className="text-sm text-gray-500 mb-3 line-clamp-2">
                        {relatedBundle.short_description ||
                          relatedBundle.description}
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-lg text-[#CB0000]">
                            ${relatedBundle.price}
                          </span>
                          <span className="text-sm text-gray-400 line-through">
                            ${relatedBundle.total_value}
                          </span>
                        </div>
                        <span className="text-xs text-gray-500">
                          {relatedBundle.product_count} products
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Mobile Sticky Buy Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 lg:hidden z-40">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-heading font-bold text-lg">
              ${bundle.price}
            </div>
            <div className="text-sm text-gray-400 line-through">
              ${bundle.total_value}
            </div>
          </div>
          <Button
            onClick={handleAddToCart}
            className={`flex-1 py-3 font-bold ${
              inCart
                ? "bg-green-600 hover:bg-green-700"
                : "bg-[#CB0000] hover:bg-[#6900FF]"
            }`}
          >
            <ShoppingCart className="w-4 h-4 mr-2" />
            {inCart ? "In Cart" : "Add Bundle"}
          </Button>
        </div>
      </div>

      <Footer />
    </>
  );
}
