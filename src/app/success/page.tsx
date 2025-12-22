"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle,
  Download,
  ArrowRight,
  Package,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useCartStore } from "@/lib/store/cart-store";

interface OrderItem {
  id?: string;
  product_id?: string;
  product_name?: string;
  name?: string;
  price: number;
  download_url?: string;
  downloadUrl?: string;
}

interface OrderData {
  orderId: string;
  items: OrderItem[];
  total: number;
  email: string;
  status?: string;
  createdAt?: string;
}

// Wrapper component to handle Suspense boundary for useSearchParams
export default function SuccessPage() {
  return (
    <Suspense fallback={<SuccessLoading />}>
      <SuccessContent />
    </Suspense>
  );
}

function SuccessLoading() {
  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen bg-gray-50">
        <div className="max-w-lg mx-auto px-4 py-16 text-center">
          <Loader2 className="w-16 h-16 text-[#CB0000] mx-auto mb-4 animate-spin" />
          <h1 className="font-heading text-2xl font-bold text-gray-900 mb-2">
            Loading Order...
          </h1>
          <p className="text-gray-500">
            Please wait while we fetch your order details.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { clearCart } = useCartStore();

  const [orderData, setOrderData] = useState<OrderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Clear cart on successful checkout
  useEffect(() => {
    clearCart();
  }, [clearCart]);

  useEffect(() => {
    async function fetchOrder() {
      if (!orderId) {
        setLoading(false);
        setError("No order ID provided");
        return;
      }

      try {
        const response = await fetch(`/api/orders/${orderId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.order) {
            // Transform API response to match our interface
            const order: OrderData = {
              orderId: data.order.orderId,
              items: data.order.items.map((item: OrderItem) => ({
                id: item.product_id || item.id,
                name: item.product_name || item.name,
                price: item.price,
                downloadUrl: item.download_url || item.downloadUrl,
              })),
              total: parseFloat(data.order.total),
              email: "", // Email comes from user session
              status: data.order.status,
              createdAt: data.order.createdAt,
            };
            setOrderData(order);
          } else {
            setError("Order not found");
          }
        } else {
          setError("Failed to fetch order");
        }
      } catch (err) {
        console.error("Error fetching order:", err);
        setError("Failed to load order");
      }

      setLoading(false);
    }

    fetchOrder();
  }, [orderId]);

  const handleDownload = async (item: OrderItem) => {
    const productId = item.id || item.product_id;
    const downloadUrl = item.downloadUrl || item.download_url;

    try {
      // Try to get a signed URL from the API first
      if (productId) {
        const response = await fetch(`/api/downloads/${productId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.downloadUrl) {
            window.open(data.downloadUrl, "_blank");
            return;
          }
        }
      }

      // Fallback: Direct download from the stored URL
      if (downloadUrl) {
        window.open(downloadUrl, "_blank");
      } else {
        toast.error("Download link not available. Please contact support.");
      }
    } catch (error) {
      console.error("Download error:", error);
      if (downloadUrl) {
        window.open(downloadUrl, "_blank");
      } else {
        toast.error("Unable to download. Please try again later.");
      }
    }
  };

  // Loading state
  if (loading) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-lg mx-auto px-4 py-16 text-center">
            <Loader2 className="w-16 h-16 text-[#CB0000] mx-auto mb-4 animate-spin" />
            <h1 className="font-heading text-2xl font-bold text-gray-900 mb-2">
              Loading Order...
            </h1>
            <p className="text-gray-500">
              Please wait while we fetch your order details.
            </p>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  // Error or no order state
  if (error || !orderData) {
    return (
      <>
        <Header />
        <main className="pt-24 pb-20 min-h-screen bg-gray-50">
          <div className="max-w-lg mx-auto px-4 py-16 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h1 className="font-heading text-2xl font-bold text-gray-900 mb-2">
              No Order Found
            </h1>
            <p className="text-gray-500 mb-8">
              {error ||
                "We couldn't find your order. Please check your account for purchase history."}
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/account">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
                  Go to My Account
                </Button>
              </Link>
              <Link href="/shop">
                <Button variant="outline">Browse Products</Button>
              </Link>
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
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Success Header */}
          <div className="text-center mb-12">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold text-[#070707] mb-3">
              Order Confirmed!
            </h1>
            <p className="text-gray-600 text-lg">
              Thank you for your purchase. Your order has been successfully
              processed.
            </p>
          </div>

          {/* Order Info Card */}
          <div className="bg-white rounded-2xl p-6 md:p-8 mb-8">
            {/* Order Details */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 pb-6 border-b">
              <div>
                <p className="text-sm text-gray-500 mb-1">Order Number</p>
                <p className="font-heading font-bold text-lg">
                  {orderData.orderId}
                </p>
              </div>
              <div className="mt-4 md:mt-0 md:text-right">
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <p className="font-medium flex items-center gap-2 md:justify-end">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  {orderData.status === "completed"
                    ? "Completed"
                    : "Processing"}
                </p>
              </div>
            </div>

            {/* Download Section */}
            <div className="mb-6">
              <h2 className="font-heading font-bold text-xl mb-4">
                Your Downloads
              </h2>
              <div className="space-y-4">
                {orderData.items.map((item, index) => (
                  <div
                    key={item.id || index}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-xl"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 rounded-lg flex items-center justify-center">
                        <Package className="w-6 h-6 text-[#CB0000]" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-[#070707]">
                          {item.name || item.product_name}
                        </h3>
                        <p className="text-sm text-gray-500">
                          Ready to download
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleDownload(item)}
                      className="bg-[#CB0000] hover:bg-[#6900FF] text-white"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <Separator className="my-6" />

            {/* Order Total */}
            <div className="flex justify-between items-center">
              <span className="font-heading font-bold text-lg">
                Order Total
              </span>
              <span className="font-heading font-bold text-2xl text-[#070707]">
                ${orderData.total.toFixed(2)}
              </span>
            </div>
          </div>

          {/* What's Next Section */}
          <div className="bg-linear-to-br from-[#0B0B0B] to-gray-900 rounded-2xl p-6 md:p-8 text-white mb-8">
            <h2 className="font-heading font-bold text-xl mb-4">
              What&apos;s Next?
            </h2>
            <ul className="space-y-4">
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-[#CB0000] rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold">1</span>
                </div>
                <div>
                  <p className="font-medium">Download Your Products</p>
                  <p className="text-white/60 text-sm">
                    Click the download buttons above to get your files
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-[#CB0000] rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold">2</span>
                </div>
                <div>
                  <p className="font-medium">Check Your Email</p>
                  <p className="text-white/60 text-sm">
                    We&apos;ve sent your receipt and download links to your
                    email
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <div className="w-6 h-6 bg-[#CB0000] rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-xs font-bold">3</span>
                </div>
                <div>
                  <p className="font-medium">Access Anytime</p>
                  <p className="text-white/60 text-sm">
                    Log in to your account to re-download or access future
                    updates
                  </p>
                </div>
              </li>
            </ul>
          </div>

          {/* Continue Shopping CTA */}
          <div className="text-center">
            <p className="text-gray-600 mb-4">
              Want to explore more resources?
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/shop">
                <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white px-8">
                  Continue Shopping
                  <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <Link href="/account">
                <Button variant="outline" className="border-gray-300">
                  Go to My Account
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
