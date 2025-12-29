"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  Loader2,
  AlertCircle,
  ArrowLeft,
  Mail,
  Calendar,
  CreditCard,
  Download,
  CheckCircle,
  Clock,
  XCircle,
  Package,
  RefreshCw,
  Users,
  ExternalLink,
  Copy,
  Tag,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

interface Product {
  id: string;
  name: string;
  slug: string;
  image_url: string;
  short_description: string;
  category: string;
  format: string;
}

interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  price: string;
  download_url?: string;
  product?: Product | null;
}

interface Customer {
  id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  avatar_url: string | null;
  clerk_id: string | null;
  created_at: string;
  total_orders: number;
}

interface Order {
  id: string;
  order_id: string;
  customer_id: string | null;
  buyer_email?: string;
  total: string;
  subtotal?: string;
  discount_amount?: string;
  discount_code?: string;
  coupon_name?: string;
  status: string;
  paddle_transaction_id: string | null;
  created_at: string;
  updated_at: string;
  order_items: OrderItem[];
  customer?: Customer | null;
}

export default function OrderDetailPage() {
  const params = useParams();
  const orderId = params.id as string;

  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<Order | null>(null);
  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleDownload = async (orderItemId: string) => {
    setDownloadingId(orderItemId);
    try {
      const response = await fetch(`/api/admin/downloads/${orderItemId}`);
      const data = await response.json();

      if (data.success && data.downloadUrl) {
        window.open(data.downloadUrl, "_blank");
      } else {
        toast.error(data.error || "Failed to get download URL");
      }
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download file");
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    async function fetchOrder() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();

        if (!authData.isAdmin) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);

        const res = await fetch(`/api/admin/orders/${orderId}`);
        if (res.ok) {
          const data = await res.json();
          setOrder(data.order);
        }
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [orderId]);

  const copyOrderId = () => {
    if (order) {
      navigator.clipboard.writeText(order.order_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#CB0000]" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button>Return Home</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Order Not Found
          </h1>
          <Link href="/admin/orders">
            <Button>Back to Orders</Button>
          </Link>
        </div>
      </div>
    );
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case "pending":
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case "refunded":
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-700";
      case "pending":
        return "bg-yellow-100 text-yellow-700";
      case "refunded":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const subtotal = order.subtotal
    ? parseFloat(order.subtotal)
    : order.order_items.reduce((sum, item) => sum + parseFloat(item.price), 0);
  const discount = order.discount_amount
    ? parseFloat(order.discount_amount)
    : 0;
  const total = parseFloat(order.total);

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content flex-1 p-8">
        {/* Back Button */}
        <Link href="/admin/orders">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Orders
          </Button>
        </Link>

        {/* Order Header */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="font-heading text-2xl font-bold text-[#070707]">
                  Order ID: {order.order_id}
                </h1>
                <button
                  onClick={copyOrderId}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                  title="Copy Order ID"
                >
                  {copied ? (
                    <CheckCircle className="w-5 h-5 text-green-500" />
                  ) : (
                    <Copy className="w-5 h-5" />
                  )}
                </button>
              </div>
              <div className="flex items-center gap-4 text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {formatDate(order.created_at)}
                </span>
                {order.paddle_transaction_id && (
                  <span className="flex items-center gap-1">
                    <CreditCard className="w-4 h-4" />
                    Paddle Transaction ID: {order.paddle_transaction_id}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <span
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium ${getStatusColor(
                  order.status
                )}`}
              >
                {getStatusIcon(order.status)}
                {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Order Items */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="font-heading text-lg font-bold text-[#070707]">
                  Order Items ({order.order_items.length})
                </h2>
              </div>
              <div className="divide-y divide-gray-100">
                {order.order_items?.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    No items in this order
                  </div>
                ) : (
                  order.order_items?.map((item) => (
                    <div key={item.id} className="p-6 flex items-start gap-4">
                      {/* Product Image */}
                      <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-gray-100 shrink-0">
                        {item.product?.image_url ? (
                          <Image
                            src={item.product.image_url}
                            alt={item.product_name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Package className="w-8 h-8 text-gray-400" />
                          </div>
                        )}
                      </div>

                      {/* Product Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="font-semibold text-gray-900 flex items-center gap-1">
                              {item.product_name}
                              <span className="ml-1">
                                {item.product?.slug && (
                                  <Link
                                    href={`/product/${item.product.slug}`}
                                    target="_blank"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                )}
                              </span>
                            </p>
                            {item.product?.short_description && (
                              <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                                {item.product.short_description}
                              </p>
                            )}
                            <div className="flex items-center gap-2 mt-2">
                              {item.product?.category && (
                                <Badge className="bg-purple-100 text-purple-700 border-0 text-xs">
                                  {item.product.category}
                                </Badge>
                              )}
                              {item.product?.format && (
                                <Badge className="bg-blue-100 text-blue-700 border-0 text-xs">
                                  {item.product.format}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <p className="font-bold text-gray-900 shrink-0">
                              ${parseFloat(item.price).toFixed(2)}
                            </p>
                            {item.download_url && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDownload(item.id)}
                                disabled={downloadingId === item.id}
                              >
                                <Download className="w-3 h-3 mr-1" />
                                {downloadingId === item.id
                                  ? "Loading..."
                                  : "Download"}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Order Summary */}
              <div className="p-6 bg-gray-50 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="text-gray-900">${subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 flex items-center gap-1">
                      <Tag className="w-4 h-4" />
                      Discount
                      {order.discount_code && (
                        <Badge className="bg-[#6900FF]/10 text-[#6900FF] border-0 text-xs ml-1">
                          {order.discount_code}
                        </Badge>
                      )}
                    </span>
                    <span className="text-green-600">
                      -${discount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="border-t border-gray-200 pt-3 flex justify-between">
                  <span className="font-heading font-bold">Total</span>
                  <span className="font-heading text-xl font-bold text-[#070707]">
                    ${total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Order Timeline */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Order Timeline</h3>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Order Placed</p>
                    <p className="text-sm text-gray-500">
                      {formatDate(order.created_at)}
                    </p>
                  </div>
                </div>
                {order.status === "completed" && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4 text-green-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">
                        Payment Completed
                      </p>
                      <p className="text-sm text-gray-500">
                        Downloads available
                      </p>
                    </div>
                  </div>
                )}
                {order.status === "refunded" && (
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                      <XCircle className="w-4 h-4 text-red-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">Refunded</p>
                      <p className="text-sm text-gray-500">
                        Order was refunded
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Customer Info */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Customer</h3>
              {order.customer ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    {order.customer.avatar_url ? (
                      <Image
                        width={15}
                        height={15}
                        src={order.customer.avatar_url}
                        alt={order.customer.first_name || "Customer"}
                        className="w-12 h-12 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-12 h-12 bg-linear-to-br from-[#CB0000] to-[#6900FF] rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-lg">
                          {(
                            order.customer.first_name?.[0] ||
                            order.customer.email[0]
                          ).toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="font-semibold text-gray-900">
                        {order.customer.first_name || order.customer.last_name
                          ? `${order.customer.first_name || ""} ${
                              order.customer.last_name || ""
                            }`.trim()
                          : "Guest"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {order.customer.email}
                      </p>
                    </div>
                  </div>

                  {/* Customer Stats */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-[#070707]">
                        {order.customer.total_orders}
                      </p>
                      <p className="text-xs text-gray-500">Total Orders</p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className="text-2xl font-bold text-[#070707]">
                        {order.customer.clerk_id ? "✓" : "—"}
                      </p>
                      <p className="text-xs text-gray-500">Account</p>
                    </div>
                  </div>

                  <p className="text-xs text-gray-400">
                    Customer since {formatDate(order.customer.created_at)}
                  </p>
                </div>
              ) : order.buyer_email ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-linear-to-br from-gray-400 to-gray-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-lg">
                        {order.buyer_email[0].toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900">Guest Buyer</p>
                      <p className="text-sm text-gray-500">
                        {order.buyer_email}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    asChild
                  >
                    <a href={`mailto:${order.buyer_email}`}>
                      <Mail className="w-4 h-4 mr-2" />
                      Email Buyer
                    </a>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Users className="w-6 h-6 text-gray-400" />
                  </div>
                  <p className="text-gray-500 text-sm">Guest Checkout</p>
                  <p className="text-xs text-gray-400">No email available!</p>
                </div>
              )}
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Quick Actions</h3>
              <div className="space-y-2">
                {order.customer && (
                  <>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start"
                      asChild
                    >
                      <a href={`mailto:${order.customer.email}`}>
                        <Mail className="w-4 h-4 mr-2" />
                        Email Customer
                      </a>
                    </Button>
                    <Link href={`/admin/customers/${order.customer_id}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full justify-start"
                      >
                        <Users className="w-4 h-4 mr-2" />
                        View Customer
                      </Button>
                    </Link>
                  </>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start mt-2"
                  disabled={resendingConfirmation}
                  onClick={async () => {
                    setResendingConfirmation(true);
                    try {
                      const response = await fetch(
                        `/api/admin/orders/${order.id}/resend-confirmation`,
                        { method: "POST" }
                      );
                      const data = await response.json();
                      if (data.success) {
                        setConfirmationSent(true);
                        toast.success("Confirmation email sent!");
                        setTimeout(() => setConfirmationSent(false), 3000);
                      } else {
                        toast.error(data.error || "Failed to send email");
                      }
                    } catch {
                      toast.error("Failed to send confirmation email");
                    } finally {
                      setResendingConfirmation(false);
                    }
                  }}
                >
                  {confirmationSent ? (
                    <>
                      <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                      Email Sent!
                    </>
                  ) : resendingConfirmation ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2" />
                      Resend Confirmation
                    </>
                  )}
                </Button>

                {order.customer && order.order_items.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    disabled={sendingEmail}
                    onClick={async () => {
                      if (!order.customer) return;
                      setSendingEmail(true);
                      const productLinks = order.order_items
                        .filter((item) => item.product?.slug)
                        .map(
                          (item) =>
                            `${window.location.origin}/product/${item.product?.slug}`
                        )
                        .join("\n");
                      const subject = `Your Products from Zero Headache - Order ${order.order_id}`;
                      const body = `Hi ${order.customer.first_name || "there"},\n\nHere are the links to your purchased products:\n\n${productLinks}\n\nThank you for your purchase!\n\nZero Headache Team`;
                      window.location.href = `mailto:${order.customer.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                      setEmailSent(true);
                      setSendingEmail(false);
                      setTimeout(() => setEmailSent(false), 3000);
                    }}
                  >
                    {emailSent ? (
                      <>
                        <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                        Email Client Opened
                      </>
                    ) : sendingEmail ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Opening...
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4 mr-2" />
                        Send Product Links
                      </>
                    )}
                  </Button>
                )}
              </div>
            </div>

            {/* Payment Details */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold mb-4">Payment Details</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <Badge className={getStatusColor(order.status)}>
                    {order.status}
                  </Badge>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Amount</span>
                  <span className="font-semibold">${total.toFixed(2)}</span>
                </div>
                {order.paddle_transaction_id && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Transaction ID</span>
                    <span className="font-mono text-xs">
                      {order.paddle_transaction_id.slice(0, 12)}...
                    </span>
                  </div>
                )}
                {order.discount_code && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Coupon</span>
                    <Badge className="bg-[#6900FF]/10 text-[#6900FF] border-0">
                      {order.discount_code}
                    </Badge>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
