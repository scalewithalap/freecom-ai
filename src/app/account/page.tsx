"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useUser, useClerk } from "@clerk/nextjs";
import {
  Download,
  Package,
  User,
  CreditCard,
  LogOut,
  Check,
  Loader2,
  Star,
  Heart,
  ShoppingBag,
  Settings,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { ProductCard } from "@/components/products/ProductCard";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { Product } from "@/lib/data/products";
import { SubscriptionTab } from "@/components/subscription/SubscriptionTab";
import { OrdersTab } from "@/components/account/OrdersTab";
import { SettingsTab } from "@/components/account/SettingsTab";
import { HeroOrbs, MinimalOrbs } from "@/components/shared/PageAnimations";

interface Purchase {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  productDescription: string;
  downloadUrl: string;
  price: number;
  orderId: string;
  purchasedAt: string;
  downloadedAt: string | null;
}

// Fetch purchases from Supabase API only
function usePurchases(userId: string | undefined) {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasFetched, setHasFetched] = useState(false);

  useEffect(() => {
    async function fetchPurchases() {
      // Wait for userId to be available
      if (!userId) {
        return;
      }

      try {
        setLoading(true);
        const response = await fetch("/api/purchases");
        if (response.ok) {
          const data = await response.json();
          setPurchases(data.purchases || []);
        } else {
          setError("Failed to fetch purchases");
        }
      } catch (err) {
        console.error("Error fetching purchases:", err);
        setError("Failed to load purchases");
      } finally {
        setLoading(false);
        setHasFetched(true);
      }
    }

    fetchPurchases();
  }, [userId]);

  // Return loading as true if we haven't fetched yet (waiting for userId)
  return { purchases, loading: !hasFetched || loading, error };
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
    specs: [],
    features: [],
    whatYouGet: [],
    faq: [],
    downloadUrl: String(p.download_url || ""),
  };
}

// Bundle type for saved items
interface SavedBundle {
  id: string;
  slug: string;
  name: string;
  description?: string;
  short_description?: string;
  price: number;
  image_url?: string;
  products: { id: string; name: string }[];
  product_count: number;
  total_value: number;
  savings: number;
  savings_percent: number;
}

// Saved Items Tab Component
function SavedItemsTab() {
  const { savedItems, syncWithServer, removeItem } = useWishlistStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [bundles, setBundles] = useState<SavedBundle[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasSynced, setHasSynced] = useState(false);
  const { isSignedIn } = useUser();

  useEffect(() => {
    if (isSignedIn && !hasSynced) {
      syncWithServer();
      setHasSynced(true);
    }
  }, [isSignedIn, syncWithServer, hasSynced]);

  useEffect(() => {
    let isCancelled = false;

    async function fetchSavedItems() {
      if (savedItems.length === 0) {
        if (!isCancelled) {
          setProducts([]);
          setBundles([]);
          setLoading(false);
        }
        return;
      }

      // Fetch all bundles once to check if saved items are bundles
      let allBundles: SavedBundle[] = [];
      try {
        const bundlesRes = await fetch("/api/bundles");
        if (bundlesRes.ok) {
          const bundlesData = await bundlesRes.json();
          allBundles = bundlesData.bundles || [];
        }
      } catch {
        // Continue without bundles
      }

      // Create a map of bundle IDs for faster lookup
      const bundleMap = new Map<string, SavedBundle>();
      allBundles.forEach((b) => bundleMap.set(b.id, b));

      // Separate saved items into products and bundles
      const savedBundles: SavedBundle[] = [];
      const productIdsToFetch: string[] = [];

      savedItems.forEach((itemId) => {
        const bundle = bundleMap.get(itemId);
        if (bundle) {
          savedBundles.push(bundle);
        } else {
          productIdsToFetch.push(itemId);
        }
      });

      // Fetch product details for non-bundle saved items
      const productResults = await Promise.all(
        productIdsToFetch.map(async (productId) => {
          try {
            const res = await fetch(`/api/products/${productId}`);
            if (res.ok) {
              const data = await res.json();
              return dbProductToProduct(data.product);
            }
          } catch {
            // Skip failed fetches
          }
          return null;
        })
      );

      if (!isCancelled) {
        setProducts(productResults.filter((p): p is Product => p !== null));
        setBundles(savedBundles);
        setLoading(false);
      }
    }

    fetchSavedItems();

    return () => {
      isCancelled = true;
    };
  }, [savedItems]);

  const totalSavedCount = products.length + bundles.length;

  if (loading) {
    return (
      <div className="glass-content-card p-12">
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin mb-4" />
          <p className="text-(--zh-body)/60">Loading saved items...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-content-card p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading font-bold text-xl text-zh-headline">
          Saved Items
        </h2>
        {totalSavedCount > 0 && (
          <Badge className="bg-pink-100 text-pink-700 border-0 font-semibold px-3 py-1">
            <Heart className="w-3 h-3 mr-1 fill-pink-700" />
            {totalSavedCount} saved
          </Badge>
        )}
      </div>

      {totalSavedCount === 0 ? (
        <div className="text-center py-12">
          <div className="w-16 h-16 rounded-full bg-linear-to-br from-pink-100 to-pink-50 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-8 h-8 text-pink-300" />
          </div>
          <h3 className="font-heading font-bold text-xl text-zh-headline mb-2">
            No Saved Items
          </h3>
          <p className="text-(--zh-body)/60 mb-6">
            Products and bundles you save will appear here for easy access.
          </p>
          <Link href="/shop">
            <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold rounded-full px-6">
              Browse Products
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Bundles Section */}
          {bundles.length > 0 && (
            <div>
              <h3 className="font-heading font-semibold text-lg text-zh-headline mb-4 flex items-center gap-2">
                <Package className="w-5 h-5 text-purple-600" />
                Saved Bundles ({bundles.length})
              </h3>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {bundles.map((bundle) => (
                  <div
                    key={bundle.id}
                    className="relative bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:border-purple-600/30 transition-all group"
                  >
                    {/* Remove button */}
                    <button
                      onClick={() => removeItem(bundle.id)}
                      className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm border border-gray-200 flex items-center justify-center hover:bg-red-50 hover:border-red-300 transition-colors"
                    >
                      <Heart className="w-4 h-4 text-zh-primary fill-(--zh-primary)" />
                    </button>

                    {/* Bundle badge */}
                    <div className="absolute top-3 left-3 z-10">
                      <Badge className="bg-purple-600 text-white border-0 font-semibold text-xs">
                        Bundle
                      </Badge>
                    </div>

                    {/* Image */}
                    <Link href={`/bundles/${bundle.slug}`}>
                      <div className="relative aspect-4/3 bg-gray-100">
                        {bundle.image_url ? (
                          <Image
                            src={bundle.image_url}
                            alt={bundle.name}
                            fill
                            className="object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <Package className="w-12 h-12 text-gray-300" />
                          </div>
                        )}
                        {/* Savings overlay */}
                        {bundle.savings_percent > 0 && (
                          <div className="absolute bottom-2 right-2 bg-green-600 text-white text-xs font-bold px-2 py-1 rounded">
                            Save {bundle.savings_percent}%
                          </div>
                        )}
                      </div>
                    </Link>

                    {/* Content */}
                    <div className="p-4">
                      <Link href={`/bundles/${bundle.slug}`}>
                        <h4 className="font-heading font-bold text-zh-headline group-hover:text-purple-600 transition-colors line-clamp-2 mb-2">
                          {bundle.name}
                        </h4>
                      </Link>
                      <p className="text-sm text-gray-500 mb-3">
                        {bundle.product_count} products included
                      </p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-bold text-lg text-zh-primary">
                            ${bundle.price}
                          </span>
                          <span className="text-sm text-gray-400 line-through">
                            ${bundle.total_value}
                          </span>
                        </div>
                        <Link href={`/bundles/${bundle.slug}`}>
                          <Button
                            size="sm"
                            className="bg-zh-primary hover:bg-purple-600 text-white font-semibold"
                          >
                            View Bundle
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Products Section */}
          {products.length > 0 && (
            <div>
              {bundles.length > 0 && (
                <h3 className="font-heading font-semibold text-lg text-zh-headline mb-4 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-zh-primary" />
                  Saved Products ({products.length})
                </h3>
              )}
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AccountPage() {
  const { user, isLoaded } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const { purchases, loading: purchasesLoading } = usePurchases(user?.id);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const handleSignOut = () => {
    signOut({ redirectUrl: "/" });
  };

  const [reviewProduct, setReviewProduct] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [reviewedProducts, setReviewedProducts] = useState<Set<string>>(
    new Set()
  );

  // Fetch user's existing reviews on mount
  useEffect(() => {
    if (!user?.id) return;
    fetch("/api/reviews?userId=" + user.id)
      .then((res) => res.json())
      .then((data) => {
        if (data.reviews && Array.isArray(data.reviews)) {
          const reviewedIds = new Set<string>(
            data.reviews.map((r: { product_id: string }) => r.product_id)
          );
          setReviewedProducts(reviewedIds);
        }
      })
      .catch(() => {});
  }, [user?.id]);

  const handleReviewSuccess = () => {
    if (reviewProduct) {
      setReviewedProducts((prev) => new Set([...prev, reviewProduct.id]));
    }
  };

  const handleDownload = async (
    productId: string,
    downloadUrl: string,
    productName: string
  ) => {
    setDownloadingId(productId);

    try {
      // Try API first for signed URLs (Supabase Storage)
      const response = await fetch(`/api/downloads/${productId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.downloadUrl) {
          // Use the product name from the API response (from Supabase) or fallback to passed name
          const fileName = data.productName || productName;

          try {
            // Fetch the actual file
            const fileResponse = await fetch(data.downloadUrl);
            if (fileResponse.ok) {
              const blob = await fileResponse.blob();

              // Get the file extension from the original URL or Content-Type
              const contentType =
                fileResponse.headers.get("content-type") || "";
              let extension = "";

              // Try to extract extension from URL
              const urlPath = new URL(data.downloadUrl).pathname;
              const urlExt = urlPath.split(".").pop();
              if (urlExt && urlExt.length <= 5 && urlExt !== urlPath) {
                extension = `.${urlExt}`;
              } else if (contentType.includes("zip")) {
                extension = ".zip";
              } else if (contentType.includes("pdf")) {
                extension = ".pdf";
              } else if (contentType.includes("rar")) {
                extension = ".rar";
              } else if (contentType.includes("epub")) {
                extension = ".epub";
              } else if (contentType.includes("docx")) {
                extension = ".docx";
              } else if (contentType.includes("xlsx")) {
                extension = ".xlsx";
              } else if (contentType.includes("pptx")) {
                extension = ".pptx";
              } else if (contentType.includes("m4a")) {
                extension = ".m4a";
              } else if (contentType.includes("mp3")) {
                extension = ".mp3";
              } else if (contentType.includes("mp4")) {
                extension = ".mp4";
              } else if (contentType.includes("mkv")) {
                extension = ".mkv";
              } else if (contentType.includes("mov")) {
                extension = ".mov";
              } else if (contentType.includes("wav")) {
                extension = ".wav";
              } else if (
                contentType.includes("figma") ||
                contentType.includes("application/octet-stream")
              ) {
                extension = ".fig";
              }

              // Create sanitized filename
              const sanitizedName = fileName
                .replace(/[^a-zA-Z0-9\s-]/g, "")
                .replace(/\s+/g, "-")
                .toLowerCase();
              const finalFileName = `${sanitizedName}${extension}`;

              // Create download link
              const url = window.URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = finalFileName;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.URL.revokeObjectURL(url);

              setDownloadingId(null);
              return;
            }
          } catch (blobError) {
            console.warn(
              "Blob download failed, falling back to window.open:",
              blobError
            );
            // Fallback to window.open if blob approach fails
            window.open(data.downloadUrl, "_blank");
            setDownloadingId(null);
            return;
          }
        }
      }
    } catch (error) {
      console.warn("API download failed, using direct URL:", error);
    }

    // Fallback: Direct download from stored URL
    if (downloadUrl) {
      window.open(downloadUrl, "_blank");
    } else {
      toast.error("Download link not available. Please contact support.");
    }

    setDownloadingId(null);
  };

  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

  if (!isLoaded) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="glass-content-card p-8">
              <div className="animate-pulse">
                <div className="h-8 bg-gray-200/60 rounded w-48 mb-4"></div>
                <div className="h-4 bg-gray-200/60 rounded w-32"></div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <motion.div
            className="flex flex-col md:flex-row md:items-center md:justify-between mb-8"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div>
              <h1 className="font-heading text-3xl font-bold text-zh-headline">
                My Account
              </h1>
              <p className="text-(--zh-body)/60 mt-1">
                Welcome back,{" "}
                {user?.firstName || user?.emailAddresses[0]?.emailAddress}
              </p>
            </div>
            <Button
              onClick={handleSignOut}
              variant="outline"
              className="mt-4 md:mt-0 text-zh-headline/60 hover:text-zh-primary hover:border-zh-primary hover:bg-transparent rounded-full px-6"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </Button>
          </motion.div>

          {/* Tabs */}
          <Tabs defaultValue="downloads" className="w-full">
            <TabsList className="w-full justify-start glass-content-card mb-6 py-5 px-0 rounded-xl">
              <TabsTrigger
                value="downloads"
                className="font-bold flex-1 data-[state=active]:bg-zh-primary data-[state=active]:text-white py-5 px-3 rounded-lg"
              >
                <Download className="w-4 h-4 mr-1" />
                Downloads
              </TabsTrigger>
              <TabsTrigger
                value="orders"
                className="font-bold flex-1 data-[state=active]:bg-zh-primary data-[state=active]:text-white py-5 px-3 rounded-lg"
              >
                <ShoppingBag className="w-4 h-4 mr-1" />
                Orders
              </TabsTrigger>
              <TabsTrigger
                value="subscription"
                className="font-bold flex-1 data-[state=active]:bg-zh-primary data-[state=active]:text-white py-5 px-3 rounded-lg"
              >
                <CreditCard className="w-4 h-4 mr-1" />
                Premium
              </TabsTrigger>
              <TabsTrigger
                value="saved"
                className="font-bold flex-1 data-[state=active]:bg-zh-primary data-[state=active]:text-white py-5 px-3 rounded-lg"
              >
                <Heart className="w-4 h-4 mr-1" />
                Saved
              </TabsTrigger>

              <TabsTrigger
                value="profile"
                className="font-bold flex-1 data-[state=active]:bg-zh-primary data-[state=active]:text-white py-5 px-3 rounded-lg"
              >
                <User className="w-4 h-4 mr-1" />
                Profile
              </TabsTrigger>
              <TabsTrigger
                value="settings"
                className="font-bold flex-1 data-[state=active]:bg-zh-primary data-[state=active]:text-white py-5 px-3 rounded-lg"
              >
                <Settings className="w-4 h-4 mr-1" />
                Settings
              </TabsTrigger>
            </TabsList>

            {/* Downloads Tab */}
            <TabsContent value="downloads">
              {purchasesLoading ? (
                <div className="glass-content-card p-12">
                  <div className="flex flex-col items-center justify-center">
                    <Loader2 className="w-12 h-12 text-zh-primary animate-spin mb-4" />
                    <p className="text-(--zh-body)/60">
                      Loading your purchases...
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Stats Dashboard */}
                  {purchases.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="glass-feature-card p-5">
                        <div className="flex items-center gap-3 mb-2">
                          <Package className="w-6 h-6 text-zh-primary" />
                          <span className="text-zh-headline text-lg font-bold">
                            Products Purchased
                          </span>
                        </div>
                        <p className="text-3xl font-bold font-heading text-zh-headline">
                          {purchases.length}
                        </p>
                      </div>
                      <div className="glass-feature-card p-5">
                        <div className="flex items-center gap-3 mb-2">
                          <CreditCard className="w-6 h-6 text-zh-primary" />
                          <span className="text-zh-headline text-lg font-bold">
                            Total Spent
                          </span>
                        </div>
                        <p className="text-3xl font-bold font-heading text-zh-headline">
                          $
                          {purchases
                            .reduce((sum, p) => sum + (p.price || 0), 0)
                            .toFixed(2)}
                        </p>
                      </div>
                      <div className="glass-feature-card p-5">
                        <div className="flex items-center gap-3 mb-2">
                          <Star className="w-6 h-6 text-zh-primary" />
                          <span className="text-zh-headline text-lg font-bold">
                            Reviews Left
                          </span>
                        </div>
                        <p className="text-3xl font-bold font-heading text-zh-headline">
                          {reviewedProducts.size}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="glass-content-card p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="font-heading font-bold text-xl text-zh-headline">
                        Your Purchased Products
                      </h2>
                      {purchases.length > 0 && (
                        <Badge className="bg-green-100 text-green-700 border-0 font-semibold px-3 py-1">
                          {purchases.length} product
                          {purchases.length !== 1 ? "s" : ""}
                        </Badge>
                      )}
                    </div>

                    {purchases.length === 0 ? (
                      <div className="text-center py-12">
                        <div className="w-16 h-16 rounded-full bg-linear-to-br from-zh-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-4">
                          <Package className="w-8 h-8 text-(--zh-body)/30" />
                        </div>
                        <h3 className="font-heading font-bold text-xl text-zh-headline mb-2">
                          No Purchases Yet
                        </h3>
                        <p className="text-(--zh-body)/60 mb-6">
                          Your purchased products will appear here for easy
                          access.
                        </p>
                        <Link href="/shop">
                          <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold rounded-full px-6">
                            Browse Products
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {purchases.map((purchase, index) => (
                          <div
                            key={purchase.id || index}
                            className="flex items-center justify-between p-4 glass-feature-card"
                          >
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                              {/* Product Image */}
                              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-linear-to-br from-zh-primary/10 to-purple-600/10 shrink-0">
                                {purchase.productImage ? (
                                  <Image
                                    src={purchase.productImage}
                                    alt={purchase.productName}
                                    fill
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Package className="w-6 h-6 text-zh-primary" />
                                  </div>
                                )}
                              </div>
                              {/* Product Info */}
                              <div className="min-w-0 flex-1">
                                <a
                                  href={`/product/${purchase.productSlug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-bold text-zh-headline hover:text-zh-primary transition-colors cursor-pointer block truncate"
                                >
                                  <h3>{purchase.productName}</h3>
                                </a>
                                {purchase.productDescription && (
                                  <p className="text-sm text-gray-500 line-clamp-1 mt-0.5">
                                    {purchase.productDescription}
                                  </p>
                                )}
                                <p className="text-xs text-gray-400 mt-1">
                                  Purchased{" "}
                                  {new Date(
                                    purchase.purchasedAt
                                  ).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Button
                                onClick={() =>
                                  handleDownload(
                                    purchase.productId,
                                    purchase.downloadUrl,
                                    purchase.productName
                                  )
                                }
                                disabled={downloadingId === purchase.productId}
                                className="bg-zh-primary hover:bg-purple-600 text-white font-bold"
                              >
                                {downloadingId === purchase.productId ? (
                                  <Loader2 className="w-4 h-4 mr-0.5 animate-spin" />
                                ) : (
                                  <Download className="w-4 h-4 mr-0.5" />
                                )}
                                Download
                              </Button>
                              {!reviewedProducts.has(purchase.productId) ? (
                                <Button
                                  onClick={() =>
                                    setReviewProduct({
                                      id: purchase.productId,
                                      name: purchase.productName,
                                    })
                                  }
                                  variant="outline"
                                  className="border-purple-600 text-purple-600 hover:bg-purple-600 hover:text-white"
                                >
                                  <Star className="w-4 h-4 mr-0.5" />
                                  Review
                                </Button>
                              ) : (
                                <span className="font-semibold text-xs text-green-600 border border-green-600 rounded-lg flex items-center gap-1 px-3 py-2.5">
                                  <Check className="w-3 h-3 mr-0.5" /> Reviewed
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </TabsContent>

            {/* Orders Tab */}
            <TabsContent value="orders">
              <OrdersTab
                purchases={purchases}
                purchasesLoading={purchasesLoading}
                onDownload={handleDownload}
                downloadingId={downloadingId}
              />
            </TabsContent>

            {/* Saved Items Tab */}
            <TabsContent value="saved">
              <SavedItemsTab />
            </TabsContent>

            {/* Subscription Tab */}
            <TabsContent value="subscription">
              <SubscriptionTab />
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile">
              <div className="glass-content-card p-6">
                <h2 className="font-heading font-bold text-xl text-zh-headline mb-6">
                  Profile Information
                </h2>

                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 glass-feature-card">
                    <div className="relative w-16 h-16 bg-linear-to-br from-zh-primary to-purple-600 rounded-full flex items-center justify-center overflow-hidden shrink-0">
                      {user?.imageUrl ? (
                        <Image
                          src={user.imageUrl}
                          alt={user.firstName || "User"}
                          width={64}
                          height={64}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <span className="text-white font-heading font-bold text-xl">
                          {(
                            user?.firstName ||
                            user?.emailAddresses[0]?.emailAddress ||
                            "U"
                          )
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-zh-headline">
                        {user?.firstName} {user?.lastName}
                      </h3>
                      <p className="text-(--zh-body)/60">
                        {user?.emailAddresses[0]?.emailAddress}
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 glass-feature-card">
                      <p className="text-sm text-(--zh-body)/50 mb-1">
                        Member Since
                      </p>
                      <p className="font-medium text-zh-headline">
                        {user?.createdAt
                          ? new Date(user.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              }
                            )
                          : "N/A"}
                      </p>
                    </div>
                    <div className="p-4 glass-feature-card">
                      <p className="text-sm text-(--zh-body)/50 mb-1">
                        Products Owned
                      </p>
                      <p className="font-medium text-zh-headline">
                        {purchases.length} products
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200/60">
                    <h3 className="font-semibold text-zh-headline mb-4">
                      Account Actions
                    </h3>
                    <div className="flex flex-wrap gap-4">
                      <Button
                        variant="outline"
                        onClick={() => openUserProfile()}
                        className="rounded-full px-6"
                      >
                        Manage Account
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings">
              <SettingsTab />
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />

      {/* Review Modal */}
      {reviewProduct && (
        <ReviewForm
          productId={reviewProduct.id}
          productName={reviewProduct.name}
          onClose={() => setReviewProduct(null)}
          onSuccess={handleReviewSuccess}
        />
      )}
    </>
  );
}
