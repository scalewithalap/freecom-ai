"use client";

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountNav } from "@/components/account/AccountNav";
import { OrdersTab } from "@/components/account/OrdersTab";
import { HeroOrbs } from "@/components/shared/PageAnimations";
import { toast } from "sonner";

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

export default function OrdersPage() {
  const { user, isLoaded } = useUser();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchPurchases() {
      if (!isLoaded || !user) return;

      try {
        const response = await fetch("/api/purchases");
        if (response.ok) {
          const data = await response.json();
          setPurchases(data.purchases || []);
        }
      } catch (error) {
        console.error("Error fetching purchases:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPurchases();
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
              let extension = ".zip";
              if (contentType.includes("pdf")) extension = ".pdf";
              else if (contentType.includes("epub")) extension = ".epub";

              const sanitizedName = fileName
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

              setDownloadingId(null);
              return;
            }
          } catch (blobError) {
            console.warn("Blob download failed:", blobError);
            window.open(data.downloadUrl, "_blank");
            setDownloadingId(null);
            return;
          }
        }
      }
    } catch (error) {
      console.warn("API download failed:", error);
    }

    if (downloadUrl) {
      window.open(downloadUrl, "_blank");
    } else {
      toast.error("Download link not available. Please contact support.");
    }

    setDownloadingId(null);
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
                  <Loader2 className="w-12 h-12 text-us-primary animate-spin" />
                </div>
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
      <main className="pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Page Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-heading text-3xl font-bold text-us-headline">
              Orders
            </h1>
            <p className="text-gray-600 mt-1">
              View your order history and download purchased products.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1">
              <OrdersTab
                purchases={purchases}
                purchasesLoading={false}
                onDownload={handleDownload}
                downloadingId={downloadingId}
              />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
