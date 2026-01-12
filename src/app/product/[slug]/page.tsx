"use client";

import { use, useState, useEffect } from "react";
import Link from "next/link";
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
  Calendar,
  Heart,
  Crown,
  Lock,
  Package,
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
import { Product } from "@/lib/data/products";
import { useCartStore } from "@/lib/store/cart-store";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { useRecentlyViewedStore } from "@/lib/store/recently-viewed-store";
import { TestimonialsSection } from "@/components/reviews/TestimonialsSection";
import { Review } from "@/components/reviews/ReviewCard";
import { ShareButtons } from "@/components/products/ShareButtons";
import { ImageGallery } from "@/components/products/ImageGallery";
import { StickyAddToCart } from "@/components/products/StickyAddToCart";
import { YouMightAlsoLikeSection } from "@/components/products/YouMightAlsoLikeSection";
import { RecentlyViewedSection } from "@/components/products/RecentlyViewedSection";
import { sanitizeRichContent } from "@/lib/sanitize";
import { MinimalOrbs } from "@/components/shared/PageAnimations";
import {
  ProductSchema,
  BreadcrumbSchema,
  FAQSchema,
} from "@/components/seo/StructuredData";
import { siteConfig } from "@/lib/site-config";

// Save for Later button component
function SaveForLaterButton({ productId }: { productId: string }) {
  const { isSaved, toggleItem } = useWishlistStore();
  const saved = isSaved(productId);

  return (
    <Button
      onClick={() => toggleItem(productId)}
      variant="outline"
      className={`w-full py-4 text-base font-semibold border-2 transition-all ${
        saved
          ? "border-zh-primary text-zh-primary bg-red-50 hover:bg-red-100"
          : "border-gray-300 text-gray-600 hover:border-zh-primary hover:text-zh-primary"
      }`}
    >
      <Heart className={`w-5 h-5 mr-2 ${saved ? "fill-zh-primary" : ""}`} />
      {saved ? "Saved to Wishlist" : "Save for Later"}
    </Button>
  );
}

// Convert DB product to Product type
function dbProductToProduct(p: Record<string, unknown>): Product {
  return {
    id: String(p.id),
    slug: String(p.slug),
    name: String(p.name),
    description: String(p.description || ""),
    shortDescription: String(p.short_description || ""),
    price: Number(p.price),
    originalPrice: p.original_price ? Number(p.original_price) : undefined,
    paddlePriceId: String(p.paddle_price_id || ""),
    category: p.category as Product["category"],
    categoryLabel: String(p.category_label || p.category),
    format: p.format as Product["format"],
    formatLabel: String(p.format_label || p.format),
    image: String(p.image_url || "/products/default.png"),
    featured: Boolean(p.featured),
    bestseller: Boolean(p.bestseller),
    specs: (Array.isArray(p.specs) ? p.specs : []).map(
      (s: Record<string, unknown>) => ({
        icon: String(s.icon || "FileText"),
        label: String(s.label || ""),
        value: String(s.value || ""),
      })
    ),
    features: Array.isArray(p.features) ? p.features.map(String) : [],
    whatYouGet: Array.isArray(p.what_you_get) ? p.what_you_get.map(String) : [],
    faq: (Array.isArray(p.faq) ? p.faq : []).map(
      (f: Record<string, unknown>) => ({
        question: String(f.question || ""),
        answer: String(f.answer || ""),
      })
    ),
    downloadUrl: String(p.download_url || ""),
    galleryImages: Array.isArray(p.gallery_images)
      ? p.gallery_images.map(String)
      : undefined,
    videoUrl: p.video_url ? String(p.video_url) : undefined,
    createdAt: p.created_at ? String(p.created_at) : undefined,
    updatedAt: p.updated_at ? String(p.updated_at) : undefined,
    isSubscriberExclusive: Boolean(p.is_subscriber_exclusive),
  };
}

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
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
  const [isSubscriber, setIsSubscriber] = useState(false);
  const { addItem, setItems, isInCart } = useCartStore();

  // Fetch product from API
  useEffect(() => {
    fetch(`/api/products/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error("Not found");
        return res.json();
      })
      .then((data) => {
        // Check if product is inactive - redirect to shop
        if (data.product && data.product.is_active === false) {
          router.replace("/shop");
          return;
        }
        // Use DB product
        setProduct(dbProductToProduct(data.product));
        setLoading(false);
      })
      .catch(() => {
        // Redirect to shop page for non-existent products
        setLoading(false);
        router.replace("/shop");
      });

    // Fetch subscription status
    fetch("/api/subscription")
      .then((res) => res.json())
      .then((data) => {
        if (data.isSubscriber) {
          setIsSubscriber(true);
        }
      })
      .catch(() => {});
  }, [slug, router]);

  // Fetch reviews for this product
  useEffect(() => {
    if (!product) return;
    fetch(`/api/reviews?productId=${product.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.reviews) {
          setReviews(data.reviews);
        }
        if (data.stats) {
          setReviewStats(data.stats);
        }
      })
      .catch(() => {
        // Silently fail - reviews section just won't show
      });
  }, [product]);

  // Track product view for analytics (views vs sales)
  useEffect(() => {
    if (!product) return;
    // Fire and forget - don't block page load
    fetch(`/api/products/${product.id}/views`, { method: "POST" }).catch(() => {
      // Silently fail - view tracking is not critical
    });
  }, [product]);

  // Add to recently viewed
  const { addItem: addToRecentlyViewed } = useRecentlyViewedStore();
  useEffect(() => {
    if (!product) return;
    addToRecentlyViewed({
      id: product.id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      originalPrice: product.originalPrice,
      image: product.image,
      type: "product",
    });
  }, [product, addToRecentlyViewed]);

  // Handle direct checkout - sets cart to only this product and redirects
  const handlePurchaseNow = () => {
    if (!product) return;
    setItems([{ product, quantity: 1 }]);
    router.push("/checkout");
  };

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  if (loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex items-center justify-center min-h-[60vh]">
            <div className="glass-content-card p-12 text-center">
              <Loader2 className="w-12 h-12 text-zh-primary mx-auto mb-4 animate-spin" />
              <p className="text-(--zh-body)/60">Loading product...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Header />
        <main className="min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 min-h-[60vh]">
            <motion.div
              className="glass-content-card p-12 max-w-md"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-zh-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-6">
                <Package className="w-8 h-8 text-(--zh-body)/30" />
              </div>
              <h1 className="font-heading text-3xl font-bold text-zh-headline mb-4">
                Product not found!
              </h1>
              <p className="text-(--zh-body)/60 mb-8">
                The product you're looking for doesn't exist.
              </p>
              <Link href="/shop">
                <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold rounded-full px-8">
                  Browse All Products
                </Button>
              </Link>
            </motion.div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const inCart = isInCart(product.id);
  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100)
    : 0;
  const isExclusive = product.isSubscriberExclusive === true;
  const isLocked = isExclusive && !isSubscriber;

  return (
    <>
      <Header />
      {/* SEO Structured Data */}
      <ProductSchema
        name={product.name}
        description={product.shortDescription || product.description}
        image={product.image}
        url={`${process.env.NEXT_PUBLIC_SITE_URL}/product/${product.slug}`}
        price={product.price}
        sku={product.id}
        category={product.categoryLabel}
        rating={reviewStats?.averageRating}
        reviewCount={reviewStats?.totalReviews}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", url: "/" },
          { name: "Shop", url: "/shop" },
          {
            name: product.categoryLabel,
            url: `/shop?category=${product.category}`,
          },
          { name: product.name },
        ]}
      />
      {product.faq.length > 0 && <FAQSchema items={product.faq} />}
      <StickyAddToCart product={product} isLocked={isLocked} />
      <main className="pt-20 pb-20 glass-page-section relative">
        <MinimalOrbs />
        <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Two Column Layout */}
          <div className="grid lg:grid-cols-2 gap-10">
            {/* Left Column - Product Image Gallery */}
            <div className="lg:sticky lg:top-24 lg:self-start">
              <ImageGallery
                images={[
                  product.image,
                  ...(product.galleryImages || []),
                ].filter((img) => img && img !== "/products/default.png")}
                productName={product.name}
                videoUrl={product.videoUrl}
              />

              {/* Discount badge */}
              {discount > 0 && (
                <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-3 flex items-center justify-between">
                  <span className="text-green-700 font-semibold">
                    🎉 Limited Time Offer!
                  </span>
                  <span className="bg-zh-primary text-white text-sm font-bold px-3 py-1 rounded-full">
                    {discount}% OFF
                  </span>
                </div>
              )}
            </div>

            {/* Right Column - Product Info */}
            <div className="space-y-4 mt-2">
              {/* Rating */}
              <div className="flex items-center gap-2">
                <div className="flex text-yellow-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className="w-6 h-6 fill-current mr-0.5"
                      viewBox="0 0 20 20"
                      stroke="#6b6b6b"
                      strokeWidth="0.5"
                    >
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  ))}
                </div>
                <span className="text-gray-600 text-sm">(50)</span>
              </div>

              {/* Title */}
              <h1 className="font-heading text-3xl md:text-4xl font-bold text-zh-headline">
                {product.name}
              </h1>

              {/* Description */}
              <p className="text-gray-800 leading-relaxed font-medium">
                {product.shortDescription}
              </p>

              {/* Created & Updated Dates */}
              {(product.createdAt || product.updatedAt) && (
                <div className="flex items-center mb-5 text-sm text-gray-700">
                  <Calendar className="w-4 h-4 mr-1.5" />
                  {product.createdAt && (
                    <span>
                      Created:{" "}
                      {new Date(product.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  )}
                  {product.updatedAt && (
                    <span className="flex items-center">
                      <span className="text-gray-500 mr-3 ml-3">•</span>
                      <Calendar className="w-4 h-4 mr-1.5" />
                      Last Updated:{" "}
                      {new Date(product.updatedAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </span>
                  )}
                </div>
              )}

              {/* Category, Format & Status Badges */}
              <div className="flex flex-wrap gap-3 mb-5">
                <Link
                  href={`/shop?category=${product.category}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Badge className="px-4 py-2 bg-purple-600/10 text-purple-600 border-0 text-sm font-semibold cursor-pointer hover:bg-purple-600/20 transition-colors">
                    {product.categoryLabel}
                  </Badge>
                </Link>
                <Link
                  href={`/shop?format=${product.format}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Badge className="px-4 py-2 bg-purple-600/10 text-black border-0 text-sm font-semibold cursor-pointer hover:bg-purple-600/20 transition-colors">
                    {product.formatLabel}
                  </Badge>
                </Link>
                {product.featured && (
                  <Badge className="px-4 py-2 bg-amber-100 text-amber-700 border-0 text-sm font-semibold">
                    ⭐ Featured
                  </Badge>
                )}
                {isExclusive && (
                  <Badge className="px-4 py-2 bg-linear-to-r from-purple-600 to-[#9B4DFF] text-white border-0 text-sm font-semibold flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" />
                    Premium Only
                  </Badge>
                )}
              </div>

              {/* Price */}
              <div className="flex items-center gap-4 mb-5">
                <div className="font-heading text-3xl font-bold text-zh-primary">
                  ${product.price.toFixed(2)}
                </div>
                {product.originalPrice && (
                  <>
                    <div className="text-gray-400 line-through font-bold text-3xl">
                      ${product.originalPrice.toFixed(2)}
                    </div>
                    <Badge
                      variant="outline"
                      className="bg-white/10 text-zh-primary font-bold border-2 text-2xl px-6 py-1.5"
                    >
                      Save ${(product.originalPrice - product.price).toFixed(0)}
                    </Badge>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              {isLocked ? (
                <div className="space-y-4">
                  <div className="bg-purple-50 border-2 border-purple-200 rounded-xl p-6 text-center">
                    <Lock className="w-10 h-10 text-purple-500 mx-auto mb-3" />
                    <h3 className="font-heading font-bold text-lg text-zh-headline mb-2">
                      Premium Only Product
                    </h3>
                    <p className="text-gray-600 mb-4">
                      This product is exclusive to {siteConfig.name} Premium
                      subscribers.
                    </p>
                    <Link href="/pricing">
                      <Button className="w-full bg-purple-600 hover:bg-zh-primary text-white font-bold py-4 text-lg">
                        <Crown className="w-5 h-5 mr-2" />
                        Subscribe to Unlock
                      </Button>
                    </Link>
                  </div>
                  <SaveForLaterButton productId={product.id} />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <Button
                      onClick={() => addItem(product)}
                      variant="outline"
                      size="lg"
                      className={`py-6 text-lg font-bold border-2 ${
                        inCart
                          ? "border-black text-black hover:bg-black hover:text-white"
                          : "border-black hover:border-zh-primary hover:text-white hover:bg-zh-primary"
                      }`}
                    >
                      <ShoppingCart className="w-5 h-5" />
                      {inCart ? "Already in Cart" : "Add to Cart"}
                    </Button>
                    <Button
                      onClick={handlePurchaseNow}
                      size="lg"
                      className="py-6 text-lg font-bold bg-zh-primary border-2 border-zh-primary hover:border-black hover:text-white hover:bg-black"
                    >
                      <CircleCheckBig className="w-5 h-5" />
                      Purchase Now
                    </Button>
                  </div>

                  {/* Save for Later Button */}
                  <SaveForLaterButton productId={product.id} />
                </>
              )}

              {/* Social Sharing */}
              <div className="pt-4">
                <ShareButtons
                  title={product.name}
                  description={product.shortDescription}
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
                        Instant Download
                      </span>
                      <span className="text-xs text-green-600">
                        Get it immediately.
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
                        Quick Results
                      </span>
                      <span className="text-xs text-cyan-600">
                        See impact today.
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Full-Width Overview Section */}
          <div className="mt-10">
            <div className="glass-content-card p-8 overflow-hidden">
              <h2 className="font-heading text-2xl font-bold text-zh-headline mb-6 flex items-center gap-3">
                <span className="w-2 h-8 bg-linear-to-b from-zh-headline to-purple-600 rounded-full" />
                Product Overview
              </h2>
              <div
                className="prose prose-lg max-w-none text-gray-700 leading-relaxed overflow-hidden wrap-break-word
                  [&_h1]:font-heading [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-zh-headline [&_h1]:mb-4
                  [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-zh-headline [&_h2]:mb-3
                  [&_h3]:font-heading [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-zh-headline [&_h3]:mb-2
                  [&_p]:mb-4 [&_p]:leading-relaxed [&_p]:wrap-break-word
                  [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:mb-4
                  [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:mb-4
                  [&_li]:mb-2
                  [&_a]:text-purple-600 [&_a]:underline [&_a]:hover:text-zh-primary [&_a]:break-all
                  [&_strong]:font-bold [&_strong]:text-zh-headline
                  [&_blockquote]:border-l-4 [&_blockquote]:border-purple-600 [&_blockquote]:pl-4 [&_blockquote]:italic [&_blockquote]:text-gray-600
                  [&_code]:bg-gray-100 [&_code]:px-2 [&_code]:py-1 [&_code]:rounded [&_code]:font-mono [&_code]:text-sm [&_code]:break-all
                  [&_pre]:bg-gray-900 [&_pre]:text-gray-100 [&_pre]:p-4 [&_pre]:rounded-lg [&_pre]:overflow-x-auto
                  [&_img]:max-w-full [&_img]:h-auto"
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichContent(product.description),
                }}
              />
            </div>
          </div>

          {/* What You'll Get and Features Section */}
          <div className="grid lg:grid-cols-2 gap-12 mt-10">
            <div className="bg-linear-to-br from-white via-white to-purple-50/30 rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300">
              <h2 className="font-heading text-2xl font-bold text-zh-headline mb-6 flex items-center gap-3">
                <span className="w-2 h-8 bg-linear-to-b from-zh-primary to-purple-600 rounded-full" />
                What You'll Get?
              </h2>
              <div className="space-y-3">
                {product.whatYouGet.map((item, index) => (
                  <div
                    key={index}
                    className="group flex items-center gap-4 p-3 rounded-xl bg-linear-to-r from-transparent to-transparent hover:from-red-50 hover:to-transparent transition-all duration-300"
                  >
                    <div className="w-8 h-8 rounded-lg bg-linear-to-br from-zh-primary to-[#FF4444] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                      <svg
                        className="w-4 h-4 text-white"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                    <span className="text-gray-700 font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Product Details - Now showing What You Get & Features */}
            <div className="space-y-6">
              <div className="bg-linear-to-br from-white via-white to-indigo-50/30 rounded-2xl p-8 shadow-sm border border-gray-100 hover:shadow-md transition-shadow duration-300">
                <h2 className="font-heading text-2xl font-bold text-zh-headline mb-6 flex items-center gap-3">
                  <span className="w-2 h-8 bg-linear-to-b from-purple-600 to-[#9D4EDD] rounded-full" />
                  Product Features
                </h2>
                <div className="space-y-3">
                  {product.features.map((feature, index) => (
                    <div
                      key={index}
                      className="group flex items-center gap-4 p-3 rounded-xl bg-linear-to-r from-transparent to-transparent hover:from-purple-50 hover:to-transparent transition-all duration-300"
                    >
                      <div className="w-8 h-8 rounded-lg bg-linear-to-br from-purple-600 to-[#9D4EDD] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                        <svg
                          className="w-4 h-4 text-white"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13 10V3L4 14h7v7l9-11h-7z"
                          />
                        </svg>
                      </div>
                      <span className="text-gray-700 font-medium">
                        {feature}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Customer Reviews Section */}
          {(reviews.length > 0 || reviewStats) && (
            <TestimonialsSection reviews={reviews} stats={reviewStats} />
          )}

          {/* FAQ Section */}
          {product.faq.length > 0 && (
            <div className="mt-10 bg-white rounded-2xl p-8 shadow-sm border border-gray-100">
              <h2 className="font-heading text-2xl font-bold text-zh-headline mb-6 flex items-center gap-3">
                <span className="w-2 h-8 bg-linear-to-b from-zh-headline to-purple-600 rounded-full" />
                Frequently Asked Questions
              </h2>
              <Accordion
                type="single"
                collapsible
                defaultValue="item-0"
                className="space-y-4"
              >
                {product.faq.map((item, index) => (
                  <AccordionItem
                    key={index}
                    value={`item-${index}`}
                    className="bg-gray-50 rounded-xl border-0 px-6"
                  >
                    <AccordionTrigger className="text-left text-xl font-semibold hover:text-purple-600 text-zh-primary hover:no-underline py-5">
                      {item.question}
                    </AccordionTrigger>
                    <AccordionContent className="text-gray-800 font-medium text-lg pb-5">
                      {item.answer}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}

          {/* You Might Also Like Section */}
          <YouMightAlsoLikeSection
            currentProductId={product.id}
            category={product.category}
            maxItems={3}
          />

          {/* Recently Viewed Products */}
          <RecentlyViewedSection
            type="products"
            title="Recently Viewed Products"
            maxItems={3}
          />
        </div>
      </main>

      {/* Mobile Sticky Buy Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 lg:hidden z-40">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-heading font-bold text-lg">
              ${product.price}
            </div>
            {product.originalPrice && (
              <div className="text-sm text-gray-400 line-through">
                ${product.originalPrice}
              </div>
            )}
          </div>
          {isLocked ? (
            <Link href="/pricing" className="flex-1">
              <Button className="w-full py-3 font-bold bg-purple-600 hover:bg-purple-600 text-white">
                <Crown className="w-4 h-4 mr-2" />
                Upgrade to Premium
              </Button>
            </Link>
          ) : (
            <Button
              onClick={() => addItem(product)}
              className={`flex-1 py-3 font-bold ${
                inCart
                  ? "bg-green-600 hover:bg-green-700"
                  : "bg-zh-primary hover:bg-purple-600"
              }`}
            >
              <ShoppingCart className="w-4 h-4 mr-2" />
              {inCart ? "In Cart" : "Add to Cart"}
            </Button>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
}
