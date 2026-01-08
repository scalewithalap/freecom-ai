"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import {
  ArrowLeft,
  Package,
  Download,
  Loader2,
  Calendar,
  CheckCircle,
  Tag,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface OrderItem {
  id: string;
  productId: string;
  productName: string;
  price: number;
  downloadUrl?: string;
  productSlug: string;
  productImage: string;
  category: string;
  format: string;
}

interface Order {
  id: string;
  orderId: string;
  total: number;
  subtotal: number;
  discountCode: string | null;
  discountAmount: number;
  status: string;
  createdAt: string;
  buyerEmail: string;
  items: OrderItem[];
  itemCount: number;
}

export default function OrderDetailsPage() {
  const { isLoaded, isSignedIn } = useUser();
  const params = useParams();
  const orderId = params.orderId as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchOrder() {
      if (!isLoaded || !isSignedIn) return;

      try {
        const response = await fetch(`/api/orders/${orderId}`);
        if (response.ok) {
          const data = await response.json();
          setOrder(data.order);
        } else {
          setError("Order not found");
        }
      } catch (err) {
        console.error("Error fetching order:", err);
        setError("Failed to load order");
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [isLoaded, isSignedIn, orderId]);

  const handleDownload = async (productId: string, productName: string) => {
    setDownloadingId(productId);
    try {
      const response = await fetch(`/api/downloads/${productId}`);
      if (response.ok) {
        const data = await response.json();
        if (data.downloadUrl) {
          // Fetch and download with proper filename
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
        const errorData = await response.json();
        toast.error(errorData.message || "Download failed");
      }
    } catch (err) {
      console.error("Download error:", err);
      toast.error("Download failed");
    } finally {
      setDownloadingId(null);
    }
  };

  if (!isLoaded || loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-linear-to-br from-rose-50 via-white to-violet-50 pt-32 pb-20">
          <div className="container max-w-4xl mx-auto px-4">
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-12 h-12 text-zh-primary animate-spin mb-4" />
              <p className="text-gray-500">Loading order details...</p>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!isSignedIn) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-linear-to-br from-rose-50 via-white to-violet-50 pt-32 pb-20">
          <div className="container max-w-4xl mx-auto px-4 text-center">
            <h1 className="text-2xl font-bold mb-4">Sign in Required</h1>
            <p className="text-gray-600 mb-6">
              Please sign in to view your order.
            </p>
            <Link href="/login">
              <Button className="bg-zh-primary hover:bg-purple-600 text-white">
                Sign In
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (error || !order) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-linear-to-br from-rose-50 via-white to-violet-50 pt-32 pb-20">
          <div className="container max-w-4xl mx-auto px-4 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h1 className="text-2xl font-bold mb-4">Order Not Found</h1>
            <p className="text-gray-600 mb-6">
              {error ||
                "This order doesn't exist or you don't have access to it."}
            </p>
            <Link href="/account">
              <Button className="bg-zh-primary hover:bg-purple-600 text-white">
                Back to Account
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="min-h-screen bg-linear-to-br from-rose-50 via-white to-violet-50 pt-32 pb-20 relative overflow-hidden">
        <HeroOrbs />

        <div className="container max-w-4xl mx-auto px-4 relative z-10">
          {/* Back Button */}
          <Link href="/account?tab=orders">
            <Button variant="ghost" className="mb-6 -ml-2">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Orders
            </Button>
          </Link>

          {/* Order Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/40 shadow-xl p-6 mb-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Receipt className="w-6 h-6 text-zh-primary" />
                  <h1 className="font-heading text-2xl font-bold text-zh-headline">
                    Order #{order.orderId}
                  </h1>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {new Date(order.createdAt).toLocaleDateString("en-US", {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                  <span>
                    {order.itemCount} item{order.itemCount !== 1 ? "s" : ""}
                  </span>
                </div>
              </div>
              <Badge className="bg-green-100 text-green-700 border-0 font-semibold px-4 py-2 text-sm">
                <CheckCircle className="w-4 h-4 mr-1" />
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </Badge>
            </div>
          </motion.div>

          {/* Order Items */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/40 shadow-xl overflow-hidden mb-6"
          >
            <div className="p-6 border-b border-gray-100">
              <h2 className="font-heading font-bold text-lg">Order Items</h2>
            </div>
            <div className="divide-y divide-gray-100">
              {order.items.map((item) => (
                <div key={item.id} className="p-6 flex items-center gap-4">
                  {item.productImage ? (
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                      <Image
                        src={item.productImage}
                        alt={item.productName}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                      <Package className="w-8 h-8 text-gray-400" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <Link href={`/product/${item.productSlug}`}>
                      <h3 className="font-semibold text-zh-headline hover:text-zh-primary transition-colors">
                        {item.productName}
                      </h3>
                    </Link>
                    <div className="flex items-center gap-2 mt-1">
                      {item.category && (
                        <Badge variant="outline" className="text-xs">
                          {item.category}
                        </Badge>
                      )}
                      {item.format && (
                        <Badge variant="outline" className="text-xs">
                          {item.format}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-semibold text-zh-headline">
                      ${item.price.toFixed(2)}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDownload(item.productId, item.productName)
                      }
                      disabled={downloadingId === item.productId}
                      className="text-zh-primary hover:text-purple-600 mt-1"
                    >
                      {downloadingId === item.productId ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-1" />
                      ) : (
                        <Download className="w-4 h-4 mr-1" />
                      )}
                      Download
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Order Summary */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white/80 backdrop-blur-xl rounded-2xl border border-white/40 shadow-xl p-6"
          >
            <h2 className="font-heading font-bold text-lg mb-4">
              Order Summary
            </h2>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-600">
                <span>Subtotal</span>
                <span>${order.subtotal.toFixed(2)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span className="flex items-center gap-2">
                    <Tag className="w-4 h-4" />
                    Discount {order.discountCode && `(${order.discountCode})`}
                  </span>
                  <span>-${order.discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t pt-3 flex justify-between font-bold text-lg">
                <span>Total</span>
                <span className="text-zh-primary">
                  ${order.total.toFixed(2)}
                </span>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t">
              <p className="text-sm text-gray-500">
                Order confirmation was sent to{" "}
                <strong>{order.buyerEmail}</strong>
              </p>
            </div>
          </motion.div>
        </div>
      </main>
      <Footer />
    </>
  );
}
