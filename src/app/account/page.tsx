"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useUser, useClerk } from "@clerk/nextjs";
import {
  Download,
  Package,
  User,
  CreditCard,
  LogOut,
  Crown,
  Check,
  ArrowRight,
  Loader2,
  Star,
  Heart,
  ShoppingBag,
  Calendar,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { ProductCard } from "@/components/products/ProductCard";
import { useWishlistStore } from "@/lib/store/wishlist-store";
import { Product } from "@/lib/data/products";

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

// Saved Items Tab Component
function SavedItemsTab() {
  const { savedItems, syncWithServer } = useWishlistStore();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const { isSignedIn } = useUser();

  useEffect(() => {
    if (isSignedIn) {
      syncWithServer();
    }
  }, [isSignedIn, syncWithServer]);

  useEffect(() => {
    let isCancelled = false;

    async function fetchProducts() {
      if (savedItems.length === 0) {
        if (!isCancelled) {
          setProducts([]);
          setLoading(false);
        }
        return;
      }

      // Fetch product details for saved items
      const results = await Promise.all(
        savedItems.map(async (productId) => {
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
        setProducts(results.filter((p): p is Product => p !== null));
        setLoading(false);
      }
    }

    fetchProducts();

    return () => {
      isCancelled = true;
    };
  }, [savedItems]);

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-12 border-gray-300 border">
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mb-4" />
          <p className="text-gray-500">Loading saved items...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border-gray-300 border">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading font-bold text-xl">Saved Items</h2>
        {products.length > 0 && (
          <Badge className="bg-pink-100 text-pink-700 border-0 font-semibold px-3 py-1">
            <Heart className="w-3 h-3 mr-1 fill-pink-700" />
            {products.length} saved
          </Badge>
        )}
      </div>

      {products.length === 0 ? (
        <div className="text-center py-12">
          <Heart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
            No Saved Items
          </h3>
          <p className="text-gray-500 mb-6">
            Products you save will appear here for easy access.
          </p>
          <Link href="/shop">
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              Browse Products
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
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
          window.open(data.downloadUrl, "_blank");
          setDownloadingId(null);
          return;
        }
      }
    } catch (error) {
      console.warn("API download failed, using direct URL");
    }

    // Fallback: Direct download from stored URL
    if (downloadUrl) {
      window.open(downloadUrl, "_blank");
    } else {
      alert("Download link not available. Please contact support.");
    }

    setDownloadingId(null);
  };

  if (!isLoaded) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-48 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-32"></div>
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
      <main className="pt-24 pb-20 min-h-screen bg-gray-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div>
              <h1 className="font-heading text-3xl font-bold text-[#070707]">
                My Account
              </h1>
              <p className="text-gray-600 mt-1">
                Welcome back,{" "}
                {user?.firstName || user?.emailAddresses[0]?.emailAddress}
              </p>
            </div>
            <Button
              onClick={handleSignOut}
              variant="outline"
              className="mt-4 md:mt-0 text-gray-600 hover:text-black hover:border-black hover:bg-transparent"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </Button>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="downloads" className="w-full">
            <TabsList className="w-full justify-start border-gray-300 border bg-white mb-6 py-5 px-0 rounded-lg">
              <TabsTrigger
                value="downloads"
                className="font-bold flex-1 data-[state=active]:bg-[#CB0000] data-[state=active]:text-white py-5 px-3"
              >
                <Download className="w-4 h-4 mr-1" />
                Downloads
              </TabsTrigger>
              <TabsTrigger
                value="orders"
                className="font-bold flex-1 data-[state=active]:bg-[#CB0000] data-[state=active]:text-white py-5 px-3"
              >
                <ShoppingBag className="w-4 h-4 mr-1" />
                Orders
              </TabsTrigger>
              <TabsTrigger
                value="subscription"
                className="font-bold flex-1 data-[state=active]:bg-[#CB0000] data-[state=active]:text-white py-5 px-3"
              >
                <CreditCard className="w-4 h-4 mr-1" />
                Premium
              </TabsTrigger>
              <TabsTrigger
                value="saved"
                className="font-bold flex-1 data-[state=active]:bg-[#CB0000] data-[state=active]:text-white py-5 px-3"
              >
                <Heart className="w-4 h-4 mr-1" />
                Saved
              </TabsTrigger>

              <TabsTrigger
                value="profile"
                className="font-bold flex-1 data-[state=active]:bg-[#CB0000] data-[state=active]:text-white py-5 px-3"
              >
                <User className="w-4 h-4 mr-1" />
                Profile
              </TabsTrigger>
            </TabsList>

            {/* Downloads Tab */}
            <TabsContent value="downloads">
              {purchasesLoading ? (
                <div className="bg-white rounded-xl p-12">
                  <div className="flex flex-col items-center justify-center">
                    <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mb-4" />
                    <p className="text-gray-500">Loading your purchases...</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* Stats Dashboard */}
                  {purchases.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="bg-white rounded-xl p-5 border border-gray-300">
                        <div className="flex items-center gap-3 mb-2">
                          <Package className="w-6 h-6 text-[#CB0000]" />
                          <span className="text-gray-800 text-lg font-bold">
                            Products Purchased
                          </span>
                        </div>
                        <p className="text-3xl font-bold font-heading text-[#070707]">
                          {purchases.length}
                        </p>
                      </div>
                      <div className="bg-white rounded-xl p-5 border border-gray-300">
                        <div className="flex items-center gap-3 mb-2">
                          <CreditCard className="w-6 h-6 text-[#CB0000]" />
                          <span className="text-gray-800 text-lg font-bold">
                            Total Spent
                          </span>
                        </div>
                        <p className="text-3xl font-bold font-heading text-[#070707]">
                          $
                          {purchases
                            .reduce((sum, p) => sum + (p.price || 0), 0)
                            .toFixed(2)}
                        </p>
                      </div>
                      <div className="bg-white rounded-xl p-5 border border-gray-300">
                        <div className="flex items-center gap-3 mb-2">
                          <Star className="w-6 h-6 text-[#CB0000]" />
                          <span className="text-gray-800 text-lg font-bold">
                            Reviews Left
                          </span>
                        </div>
                        <p className="text-3xl font-bold font-heading text-[#070707]">
                          {reviewedProducts.size}
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="bg-white rounded-xl p-6 border border-gray-300">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="font-heading font-bold text-xl">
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
                        <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
                          No Purchases Yet
                        </h3>
                        <p className="text-gray-500 mb-6">
                          Your purchased products will appear here for easy
                          access.
                        </p>
                        <Link href="/shop">
                          <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
                            Browse Products
                          </Button>
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {purchases.map((purchase, index) => (
                          <div
                            key={purchase.id || index}
                            className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
                          >
                            <div className="flex items-center gap-4 flex-1 min-w-0">
                              {/* Product Image */}
                              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gradient-to-br from-[#CB0000]/10 to-[#6900FF]/10 shrink-0">
                                {purchase.productImage ? (
                                  <Image
                                    src={purchase.productImage}
                                    alt={purchase.productName}
                                    fill
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center">
                                    <Package className="w-6 h-6 text-[#CB0000]" />
                                  </div>
                                )}
                              </div>
                              {/* Product Info */}
                              <div className="min-w-0 flex-1">
                                <a
                                  href={`/product/${purchase.productSlug}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-bold text-[#070707] hover:text-[#CB0000] transition-colors cursor-pointer block truncate"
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
                                className="bg-[#CB0000] hover:bg-[#6900FF] text-white font-bold"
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
                                  className="border-[#6900FF] text-[#6900FF] hover:bg-[#6900FF] hover:text-white"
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
              <div className="bg-white rounded-xl p-6 border-gray-300 border">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="font-heading font-bold text-xl">
                    Order History
                  </h2>
                  {purchases.length > 0 && (
                    <Badge className="bg-blue-100 text-blue-700 border-0 font-semibold px-3 py-1">
                      {/* Group by orderId to count unique orders */}
                      {new Set(purchases.map((p) => p.orderId)).size} order
                      {new Set(purchases.map((p) => p.orderId)).size !== 1
                        ? "s"
                        : ""}
                    </Badge>
                  )}
                </div>

                {purchasesLoading ? (
                  <div className="flex flex-col items-center justify-center py-12">
                    <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mb-4" />
                    <p className="text-gray-500">Loading orders...</p>
                  </div>
                ) : purchases.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
                      No Orders Yet
                    </h3>
                    <p className="text-gray-500 mb-6">
                      Your order history will appear here after your first
                      purchase.
                    </p>
                    <Link href="/shop">
                      <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
                        Start Shopping
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Group purchases by orderId */}
                    {Object.entries(
                      purchases.reduce(
                        (acc, purchase) => {
                          const orderId = purchase.orderId || "unknown";
                          if (!acc[orderId]) {
                            acc[orderId] = [];
                          }
                          acc[orderId].push(purchase);
                          return acc;
                        },
                        {} as Record<string, typeof purchases>
                      )
                    ).map(([orderId, orderItems]) => (
                      <div
                        key={orderId}
                        className="border border-gray-200 rounded-xl overflow-hidden"
                      >
                        {/* Order Header */}
                        <div className="bg-gray-50 px-5 py-4 flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div>
                              <p className="font-semibold text-[#070707]">
                                Order #{orderId}
                              </p>
                              <p className="text-sm text-gray-500 flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {new Date(
                                  orderItems[0].purchasedAt
                                ).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                              </p>
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge className="bg-green-100 text-green-700 border-0 font-semibold">
                              Completed
                            </Badge>
                            <p className="text-sm font-semibold text-[#070707] mt-1">
                              $
                              {orderItems
                                .reduce(
                                  (sum, item) => sum + (item.price || 0),
                                  0
                                )
                                .toFixed(2)}
                            </p>
                          </div>
                        </div>
                        {/* Order Items */}
                        <div className="divide-y divide-gray-100">
                          {orderItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="px-5 py-3 flex items-center justify-between"
                            >
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                                  <Package className="w-5 h-5 text-gray-400" />
                                </div>
                                <div>
                                  <p className="font-medium text-[#070707]">
                                    {item.productName}
                                  </p>
                                  <p className="text-sm text-gray-500">
                                    {item.productDescription}
                                  </p>
                                </div>
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() =>
                                  handleDownload(
                                    item.productId,
                                    item.downloadUrl,
                                    item.productName
                                  )
                                }
                                disabled={downloadingId === item.productId}
                                className="text-[#CB0000] hover:text-[#6900FF] hover:bg-transparent"
                              >
                                {downloadingId === item.productId ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Download className="w-4 h-4" />
                                )}
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </TabsContent>

            {/* Saved Items Tab */}
            <TabsContent value="saved">
              <SavedItemsTab />
            </TabsContent>

            {/* Subscription Tab */}
            <TabsContent value="subscription">
              <div className="bg-white rounded-xl p-6 border-gray-300 border">
                <h2 className="font-heading font-bold text-xl mb-6">
                  Premium Membership
                </h2>

                <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
                  <Crown className="w-12 h-12 text-[#F5A623] mx-auto mb-4" />
                  <h3 className="font-heading font-bold text-xl text-[#070707] mb-2">
                    Unlock All Access
                  </h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">
                    Get unlimited access to all products, including new
                    releases, for just $19/month.
                  </p>

                  <ul className="flex flex-wrap justify-center gap-4 mb-6 text-sm text-gray-600">
                    {[
                      "All Products",
                      "New Releases",
                      "Priority Support",
                      "Community",
                    ].map((feature, i) => (
                      <li key={i} className="flex items-center gap-1">
                        <Check className="w-4 h-4 text-green-500" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Link href="/bundles">
                    <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white px-8">
                      Get All Access - $19/mo
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </Link>
                </div>
              </div>
            </TabsContent>

            {/* Profile Tab */}
            <TabsContent value="profile">
              <div className="bg-white rounded-xl p-6 border-gray-300 border">
                <h2 className="font-heading font-bold text-xl mb-6">
                  Profile Information
                </h2>

                <div className="space-y-6">
                  <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl">
                    <div className="relative w-16 h-16 bg-gradient-to-br from-[#CB0000] to-[#6900FF] rounded-full flex items-center justify-center overflow-hidden shrink-0">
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
                      <h3 className="font-semibold text-lg">
                        {user?.firstName} {user?.lastName}
                      </h3>
                      <p className="text-gray-500">
                        {user?.emailAddresses[0]?.emailAddress}
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-sm text-gray-500 mb-1">Member Since</p>
                      <p className="font-medium">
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
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-sm text-gray-500 mb-1">
                        Products Owned
                      </p>
                      <p className="font-medium">{purchases.length} products</p>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <h3 className="font-semibold mb-4">Account Actions</h3>
                    <div className="flex flex-wrap gap-4">
                      <Button
                        variant="outline"
                        onClick={() => openUserProfile()}
                      >
                        Manage Account
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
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
