"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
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
import {
  MinimalOrbs,
  HeroOrbs,
  staggerContainer,
  cardReveal,
} from "@/components/shared/PageAnimations";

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
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <MinimalOrbs />
        <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
          <div className="glass-content-card p-12">
            <Loader2 className="w-16 h-16 text-zh-primary mx-auto mb-4 animate-spin" />
            <h1 className="font-heading text-2xl font-bold text-zh-headline mb-2">
              Loading Order...
            </h1>
            <p className="text-(--zh-body)/60">
              Please wait while we fetch your order details.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

function SuccessContent() {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;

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
            const order: OrderData = {
              orderId: data.order.orderId,
              items: data.order.items.map((item: OrderItem) => ({
                id: item.product_id || item.id,
                name: item.product_name || item.name,
                price: item.price,
                downloadUrl: item.download_url || item.downloadUrl,
              })),
              total: parseFloat(data.order.total),
              email: "",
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
    const productName = item.name || item.product_name || "download";
    const downloadUrl = item.downloadUrl || item.download_url;

    try {
      if (productId) {
        const response = await fetch(`/api/downloads/${productId}`);
        if (response.ok) {
          const data = await response.json();
          if (data.downloadUrl) {
            // Use the product name from the API response (from Supabase)
            const fileName = data.productName || productName;

            try {
              // Fetch the actual file
              const fileResponse = await fetch(data.downloadUrl);
              if (fileResponse.ok) {
                const blob = await fileResponse.blob();

                // Get the file extension from URL or Content-Type
                const contentType =
                  fileResponse.headers.get("content-type") || "";
                let extension = "";

                try {
                  const urlPath = new URL(data.downloadUrl).pathname;
                  const urlExt = urlPath.split(".").pop();
                  if (urlExt && urlExt.length <= 5 && urlExt !== urlPath) {
                    extension = `.${urlExt}`;
                  }
                } catch {
                  /* URL parsing failed */
                }

                if (!extension) {
                  if (contentType.includes("zip")) extension = ".zip";
                  else if (contentType.includes("pdf")) extension = ".pdf";
                  else if (contentType.includes("rar")) extension = ".rar";
                  else if (contentType.includes("epub")) extension = ".epub";
                  else if (contentType.includes("docx")) extension = ".docx";
                  else if (contentType.includes("xlsx")) extension = ".xlsx";
                  else if (contentType.includes("pptx")) extension = ".pptx";
                  else if (contentType.includes("m4a")) extension = ".m4a";
                  else if (contentType.includes("mp3")) extension = ".mp3";
                  else if (contentType.includes("mp4")) extension = ".mp4";
                  else if (contentType.includes("mkv")) extension = ".mkv";
                  else if (contentType.includes("mov")) extension = ".mov";
                  else if (contentType.includes("wav")) extension = ".wav";
                  else if (
                    contentType.includes("figma") ||
                    contentType.includes("application/octet-stream")
                  )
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
                return;
              }
            } catch (blobError) {
              console.warn("Blob download failed:", blobError);
              window.open(data.downloadUrl, "_blank");
              return;
            }
          }
        }
      }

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
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <motion.div
              className="glass-content-card p-12"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <Loader2 className="w-16 h-16 text-zh-primary mx-auto mb-4 animate-spin" />
              <h1 className="font-heading text-2xl font-bold text-zh-headline mb-2">
                Loading Order...
              </h1>
              <p className="text-(--zh-body)/60">
                Please wait while we fetch your order details.
              </p>
            </motion.div>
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
        <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
          <MinimalOrbs />
          <div className="relative z-10 max-w-lg mx-auto px-4 py-16 text-center">
            <motion.div
              className="glass-content-card p-12"
              initial={shouldAnimate ? { opacity: 0, scale: 0.95 } : undefined}
              animate={shouldAnimate ? { opacity: 1, scale: 1 } : undefined}
              transition={{ duration: 0.4 }}
            >
              <div className="w-16 h-16 rounded-full bg-linear-to-br from-zh-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-(--zh-body)/30" />
              </div>
              <h1 className="font-heading text-2xl font-bold text-zh-headline mb-2">
                No Order Found
              </h1>
              <p className="text-(--zh-body)/60 mb-8">
                {error ||
                  "We couldn't find your order. Please check your account for purchase history."}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link href="/account">
                  <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold rounded-full px-6">
                    Go to My Account
                  </Button>
                </Link>
                <Link href="/shop">
                  <Button variant="outline" className="rounded-full px-6">
                    Browse Products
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

  return (
    <>
      <Header />
      <main className="pt-24 pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          {/* Success Header */}
          <motion.div
            className="text-center mb-12"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5 }}
          >
            <div className="w-20 h-20 bg-linear-to-br from-green-100 to-green-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h1 className="font-heading text-3xl md:text-4xl font-bold text-zh-headline mb-3">
              Order Confirmed!
            </h1>
            <p className="text-(--zh-body)/70 text-lg">
              Thank you for your purchase. Your order has been successfully
              processed.
            </p>
          </motion.div>

          {/* Order Info Card */}
          <motion.div
            className="glass-content-card p-6 md:p-8 mb-8"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            {/* Order Details */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 pb-6 border-b border-gray-200/60">
              <div>
                <p className="text-sm text-(--zh-body)/50 mb-1">Order Number</p>
                <p className="font-heading font-bold text-lg text-zh-headline">
                  {orderData.orderId}
                </p>
              </div>
              <div className="mt-4 md:mt-0 md:text-right">
                <p className="text-sm text-(--zh-body)/50 mb-1">Status</p>
                <p className="font-medium flex items-center gap-2 md:justify-end text-zh-headline">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  {orderData.status === "completed"
                    ? "Completed"
                    : "Processing"}
                </p>
              </div>
            </div>

            {/* Download Section */}
            <div className="mb-6">
              <h2 className="font-heading font-bold text-xl text-zh-headline mb-4">
                Your Downloads
              </h2>
              <motion.div
                className="space-y-4"
                initial={shouldAnimate ? "hidden" : undefined}
                animate={shouldAnimate ? "visible" : undefined}
                variants={staggerContainer}
              >
                {orderData.items.map((item, index) => (
                  <motion.div
                    key={item.id || index}
                    className="flex items-center justify-between p-4 glass-feature-card"
                    variants={cardReveal}
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-linear-to-br from-zh-primary/10 to-purple-600/10 rounded-lg flex items-center justify-center">
                        <Package className="w-6 h-6 text-zh-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-zh-headline">
                          {item.name || item.product_name}
                        </h3>
                        <p className="text-sm text-(--zh-body)/50">
                          Ready to download
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={() => handleDownload(item)}
                      className="bg-zh-primary hover:bg-purple-600 text-white font-bold rounded-full px-4 group"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </motion.div>
                ))}
              </motion.div>
            </div>

            <Separator className="my-6 bg-gray-200/60" />

            {/* Order Total */}
            <div className="flex justify-between items-center">
              <span className="font-heading font-bold text-lg text-zh-headline">
                Order Total
              </span>
              <span className="font-heading font-bold text-2xl text-zh-headline">
                ${orderData.total.toFixed(2)}
              </span>
            </div>
          </motion.div>

          {/* What's Next Section */}
          <motion.div
            className="glass-cta-section p-6 md:p-8 mb-8 relative overflow-hidden"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="font-heading font-bold text-xl text-zh-headline mb-4">
              What&apos;s Next?
            </h2>
            <ul className="space-y-4">
              {[
                {
                  step: 1,
                  title: "Download Your Products",
                  desc: "Click the download buttons above to get your files",
                },
                {
                  step: 2,
                  title: "Check Your Email",
                  desc: "We've sent your receipt and download links to your email",
                },
                {
                  step: 3,
                  title: "Access Anytime",
                  desc: "Log in to your account to re-download or access future updates",
                },
              ].map((item) => (
                <li key={item.step} className="flex items-start gap-3">
                  <div className="w-6 h-6 bg-zh-primary rounded-full flex items-center justify-center shrink-0 mt-0.5">
                    <span className="text-xs font-bold text-white">
                      {item.step}
                    </span>
                  </div>
                  <div>
                    <p className="font-medium text-zh-headline">{item.title}</p>
                    <p className="text-(--zh-body)/60 text-sm">{item.desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </motion.div>

          {/* Continue Shopping CTA */}
          <motion.div
            className="text-center"
            initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
            animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <p className="text-(--zh-body)/60 mb-4">
              Want to explore more resources?
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/shop">
                <Button className="bg-zh-primary hover:bg-purple-600 text-white font-bold px-8 py-6 rounded-full shadow-lg hover:shadow-xl transition-all duration-300 group">
                  Continue Shopping
                  <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
              <Link href="/account">
                <Button
                  variant="outline"
                  className="border-(--zh-headline)/20 text-zh-headline rounded-full px-8 py-6"
                >
                  Go to My Account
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
