"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import {
  Download,
  Loader2,
  Package,
  Crown,
  ArrowRight,
  Calendar,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AccountNav } from "@/components/account/AccountNav";
import { DashboardStats } from "@/components/dashboard/DashboardStats";
import { CreditUsageChart } from "@/components/dashboard/CreditUsageChart";
import { ToolUsageChart } from "@/components/dashboard/ToolUsageChart";
import { HeroOrbs } from "@/components/shared/PageAnimations";
import { useWishlistStore } from "@/lib/store/wishlist-store";

interface CreditBalance {
  totalAvailable: number;
  subscriptionCredits: number;
  subscriptionRemaining: number;
  topupCredits: number;
  currentTier: string;
  daysRemaining: number | null;
}

interface CreditTransaction {
  id: string;
  transactionType: string;
  creditsDelta: number;
  creditsBefore: number;
  creditsAfter: number;
  feature: string | null;
  description: string | null;
  createdAt: string;
}

interface Subscription {
  id: string;
  status: string;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  plan: {
    name: string;
    price: number;
    billingInterval: string;
  } | null;
}

interface Purchase {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  price: number;
  orderId: string;
  purchasedAt: string;
  downloadUrl: string;
}

export default function DashboardPage() {
  const { user, isLoaded } = useUser();
  const { savedItems, syncWithServer } = useWishlistStore();

  const [loading, setLoading] = useState(true);
  const [creditBalance, setCreditBalance] = useState<CreditBalance | null>(
    null
  );
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [creditsRes, historyRes, subRes, purchasesRes] = await Promise.all([
        fetch("/api/credits/balance"),
        fetch("/api/credits/history?limit=100"),
        fetch("/api/subscription"),
        fetch("/api/purchases"),
      ]);

      if (creditsRes.ok) {
        const data = await creditsRes.json();
        setCreditBalance(data);
      }

      if (historyRes.ok) {
        const data = await historyRes.json();
        setTransactions(data.transactions || []);
      }

      if (subRes.ok) {
        const data = await subRes.json();
        setSubscription(data.subscription);
      }

      if (purchasesRes.ok) {
        const data = await purchasesRes.json();
        setPurchases(data.purchases || []);
      }
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isLoaded && user) {
      fetchDashboardData();
      syncWithServer();
    }
  }, [isLoaded, user, fetchDashboardData, syncWithServer]);

  const handleDownload = async (productId: string, productName: string) => {
    setDownloadingId(productId);
    try {
      const response = await fetch(`/api/downloads/${productId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.downloadUrl) {
          const fileResponse = await fetch(data.downloadUrl);
          if (fileResponse.ok) {
            const blob = await fileResponse.blob();
            const contentType = fileResponse.headers.get("content-type") || "";
            let extension = ".zip";
            if (contentType.includes("pdf")) extension = ".pdf";
            else if (contentType.includes("epub")) extension = ".epub";

            const sanitizedName = productName
              .replace(/[^a-zA-Z0-9\s-]/g, "")
              .replace(/\s+/g, "-")
              .toLowerCase();

            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = `${sanitizedName}${extension}`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
          } else {
            window.open(data.downloadUrl, "_blank");
          }
        }
      } else {
        toast.error("Download failed");
      }
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Download failed");
    } finally {
      setDownloadingId(null);
    }
  };

  // Calculate subscription days remaining
  const getSubscriptionDaysRemaining = () => {
    if (!subscription?.currentPeriodEnd) return null;
    const end = new Date(subscription.currentPeriodEnd);
    const now = new Date();
    const days = Math.ceil(
      (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
    );
    return days > 0 ? days : 0;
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

  const subscriptionStatus =
    subscription?.status === "active"
      ? subscription.plan?.name || "Active"
      : "Free";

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
              Dashboard
            </h1>
            <p className="text-gray-600 mt-1">
              Welcome back, {user?.firstName || "there"}! Here&apos;s your
              account overview.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1 space-y-6">
              {/* Stats Grid */}
              <DashboardStats
                credits={{
                  available: creditBalance?.totalAvailable || 0,
                }}
                subscription={{
                  status: subscriptionStatus,
                  renewsIn: getSubscriptionDaysRemaining(),
                }}
                orders={{
                  count: purchases.length,
                }}
                saved={{
                  count: savedItems.length,
                }}
              />

              {/* Charts Row */}
              <div className="grid lg:grid-cols-2 gap-6">
                <CreditUsageChart
                  transactions={transactions}
                  isLoading={false}
                  daysToShow={14}
                />
                <ToolUsageChart transactions={transactions} isLoading={false} />
              </div>

              {/* Subscription Health Widget */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="glass-content-card p-6"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-heading font-bold text-lg text-zh-headline">
                    Subscription Status
                  </h3>
                  <Link href="/account/billing">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-zh-primary"
                    >
                      Manage <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>

                {subscription?.status === "active" ? (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center">
                      <Crown className="w-6 h-6 text-amber-500" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-zh-headline">
                          {subscription.plan?.name || "Premium"}
                        </p>
                        <Badge className="bg-green-100 text-green-700 border-0">
                          Active
                        </Badge>
                      </div>
                      <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                        <Calendar className="w-4 h-4" />
                        {subscription.currentPeriodEnd
                          ? `Renews ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
                          : "Active subscription"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-zh-headline">
                        ${subscription.plan?.price || 0}
                      </p>
                      <p className="text-sm text-gray-500">
                        /{subscription.plan?.billingInterval || "month"}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center">
                      <Crown className="w-6 h-6 text-gray-400" />
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-zh-headline">
                        Free Plan
                      </p>
                      <p className="text-sm text-gray-500">
                        Upgrade to unlock premium AI tools and exclusive
                        discounts.
                      </p>
                    </div>
                    <Link href="/billing">
                      <Button className="bg-zh-primary hover:bg-purple-600 text-white">
                        Upgrade Now
                      </Button>
                    </Link>
                  </div>
                )}
              </motion.div>

              {/* Recent Purchases */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-content-card overflow-hidden"
              >
                <div className="flex items-center justify-between p-6 border-b border-gray-100">
                  <h3 className="font-heading font-bold text-lg text-zh-headline">
                    Recent Purchases
                  </h3>
                  <Link href="/account/downloads">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-zh-primary"
                    >
                      View All <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>

                {purchases.length === 0 ? (
                  <div className="p-12 text-center">
                    <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-4">No purchases yet</p>
                    <Link href="/shop">
                      <Button className="bg-zh-primary hover:bg-purple-600 text-white">
                        Browse Products
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {purchases.slice(0, 5).map((purchase) => (
                      <div
                        key={purchase.id}
                        className="flex items-center gap-4 p-4 hover:bg-gray-50/50 transition-colors"
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                          {purchase.productImage ? (
                            <Image
                              src={purchase.productImage}
                              alt={purchase.productName}
                              fill
                              className="object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <Package className="w-5 h-5 text-gray-400" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/product/${purchase.productSlug}`}
                            className="font-medium text-zh-headline hover:text-zh-primary transition-colors line-clamp-1"
                          >
                            {purchase.productName}
                          </Link>
                          <p className="text-sm text-gray-500">
                            {new Date(
                              purchase.purchasedAt
                            ).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-medium text-zh-headline">
                            ${purchase.price.toFixed(2)}
                          </span>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              handleDownload(
                                purchase.productId,
                                purchase.productName
                              )
                            }
                            disabled={downloadingId === purchase.productId}
                            className="text-zh-primary hover:bg-zh-primary/10"
                          >
                            {downloadingId === purchase.productId ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Download className="w-4 h-4" />
                            )}
                          </Button>
                          <Link href={`/product/${purchase.productSlug}`}>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-gray-400"
                            >
                              <ExternalLink className="w-4 h-4" />
                            </Button>
                          </Link>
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
    </>
  );
}
