"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import {
  Download,
  Package,
  CreditCard,
  Star,
  Loader2,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccountNav } from "@/components/account/AccountNav";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { HeroOrbs } from "@/components/shared/PageAnimations";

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

export default function DownloadsPage() {
  const { user, isLoaded } = useUser();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [reviewProduct, setReviewProduct] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [reviewedProducts, setReviewedProducts] = useState<Set<string>>(
    new Set()
  );

  useEffect(() => {
    async function fetchData() {
      if (!isLoaded || !user) return;

      try {
        const [purchasesRes, reviewsRes] = await Promise.all([
          fetch("/api/purchases"),
          fetch(`/api/reviews?userId=${user.id}`),
        ]);

        if (purchasesRes.ok) {
          const data = await purchasesRes.json();
          setPurchases(data.purchases || []);
        }

        if (reviewsRes.ok) {
          const data = await reviewsRes.json();
          if (data.reviews && Array.isArray(data.reviews)) {
            const reviewedIds = new Set<string>(
              data.reviews.map((r: { product_id: string }) => r.product_id)
            );
            setReviewedProducts(reviewedIds);
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [isLoaded, user]);

  const handleDownload = async (
    productId: string,
    downloadUrl: string,
    productName: string
  ) => {
    setDownloadingId(productId);

    try {
      const response = await fetch(`/api/downloads/${productId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.downloadUrl) {
          const fileName = data.productName || productName;

          try {
            const fileResponse = await fetch(data.downloadUrl);
            if (fileResponse.ok) {
              const blob = await fileResponse.blob();
              const contentType =
                fileResponse.headers.get("content-type") || "";
              let extension = "";

              const urlPath = new URL(data.downloadUrl).pathname;
              const urlExt = urlPath.split(".").pop();
              if (urlExt && urlExt.length <= 5 && urlExt !== urlPath) {
                extension = `.${urlExt}`;
              } else if (contentType.includes("zip")) {
                extension = ".zip";
              } else if (contentType.includes("pdf")) {
                extension = ".pdf";
              }

              const sanitizedName = fileName
                .replace(/[^a-zA-Z0-9\s-]/g, "")
                .replace(/\s+/g, "-")
                .toLowerCase();
              const finalFileName = `${sanitizedName}${extension}`;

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
            console.warn("Blob download failed, falling back:", blobError);
            window.open(data.downloadUrl, "_blank");
            setDownloadingId(null);
            return;
          }
        }
      }
    } catch (error) {
      console.warn("API download failed, using direct URL:", error);
    }

    if (downloadUrl) {
      window.open(downloadUrl, "_blank");
    } else {
      toast.error("Download link not available. Please contact support.");
    }

    setDownloadingId(null);
  };

  const handleReviewSuccess = () => {
    if (reviewProduct) {
      setReviewedProducts((prev) => new Set([...prev, reviewProduct.id]));
    }
  };

  if (!isLoaded || loading) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="hidden lg:block w-64 shrink-0">
                <div className="glass-content-card p-4 h-96 animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="glass-content-card p-12 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const totalSpent = purchases.reduce((sum, p) => sum + (p.price || 0), 0);

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Page Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-heading text-3xl font-bold text-zh-headline">
              Downloads
            </h1>
            <p className="text-gray-600 mt-1">
              Access and download your purchased products.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1 space-y-6">
              {/* Stats Dashboard */}
              {purchases.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 md:grid-cols-3 gap-4"
                >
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
                      ${totalSpent.toFixed(2)}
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
                </motion.div>
              )}

              {/* Products List */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="glass-content-card p-6"
              >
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
                      <Package className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="font-heading font-bold text-xl text-zh-headline mb-2">
                      No Purchases Yet
                    </h3>
                    <p className="text-gray-500 mb-6">
                      Your purchased products will appear here for easy access.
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
                          <div className="min-w-0 flex-1">
                            <Link
                              href={`/product/${purchase.productSlug}`}
                              className="font-bold text-zh-headline hover:text-zh-primary transition-colors block truncate"
                            >
                              {purchase.productName}
                            </Link>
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
              </motion.div>
            </div>
          </div>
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
