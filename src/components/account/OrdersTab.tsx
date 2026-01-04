"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Download,
  Package,
  Loader2,
  ShoppingBag,
  Calendar,
  Filter,
  ChevronLeft,
  ChevronRight,
  Archive,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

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

interface OrdersTabProps {
  purchases: Purchase[];
  purchasesLoading: boolean;
  onDownload: (
    productId: string,
    downloadUrl: string,
    productName: string
  ) => void;
  downloadingId: string | null;
}

type DateFilter = "all" | "30days" | "90days" | "year";

export function OrdersTab({
  purchases,
  purchasesLoading,
  onDownload,
  downloadingId,
}: OrdersTabProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [downloadingAll, setDownloadingAll] = useState(false);
  const ordersPerPage = 5;

  // Group purchases by orderId
  const allOrders = useMemo(() => {
    return Object.entries(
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
    ).map(([orderId, items]) => ({
      orderId,
      items,
      date: items[0]?.purchasedAt || "",
      total: items.reduce((sum, item) => sum + (item.price || 0), 0),
    }));
  }, [purchases]);

  // Filter orders by date
  const filteredOrders = useMemo(() => {
    if (dateFilter === "all") return allOrders;

    const now = new Date();
    const filterDays = {
      "30days": 30,
      "90days": 90,
      year: 365,
    }[dateFilter];

    const cutoffDate = new Date(
      now.getTime() - filterDays * 24 * 60 * 60 * 1000
    );

    return allOrders.filter((order) => new Date(order.date) >= cutoffDate);
  }, [allOrders, dateFilter]);

  // Paginate orders
  const totalPages = Math.ceil(filteredOrders.length / ordersPerPage);
  const paginatedOrders = useMemo(() => {
    const start = (currentPage - 1) * ordersPerPage;
    return filteredOrders.slice(start, start + ordersPerPage);
  }, [filteredOrders, currentPage]);

  // Reset page when filter changes
  const handleDateFilterChange = (filter: DateFilter) => {
    setDateFilter(filter);
    setCurrentPage(1);
  };

  // Bulk download all products with proper filenames
  const handleBulkDownload = async () => {
    setDownloadingAll(true);
    try {
      // Get all product IDs from purchases
      const productIds = [...new Set(purchases.map((p) => p.productId))];
      const productNameMap = new Map(
        purchases.map((p) => [p.productId, p.productName])
      );

      const response = await fetch("/api/downloads/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productIds }),
      });

      if (response.ok) {
        const data = await response.json();
        // Download each file with proper filename
        if (data.downloads && Array.isArray(data.downloads)) {
          for (const download of data.downloads) {
            if (download.downloadUrl) {
              const productName =
                download.productName ||
                productNameMap.get(download.productId) ||
                "download";

              try {
                // Fetch the actual file
                const fileResponse = await fetch(download.downloadUrl);
                if (fileResponse.ok) {
                  const blob = await fileResponse.blob();

                  // Get the file extension from URL or Content-Type
                  const contentType =
                    fileResponse.headers.get("content-type") || "";
                  let extension = "";

                  try {
                    const urlPath = new URL(download.downloadUrl).pathname;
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
                  const sanitizedName = productName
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

                  // Small delay between downloads to prevent overwhelming browser
                  await new Promise((resolve) => setTimeout(resolve, 500));
                } else {
                  // Fallback to window.open if blob fails
                  window.open(download.downloadUrl, "_blank");
                }
              } catch {
                // Fallback
                window.open(download.downloadUrl, "_blank");
              }
            }
          }
        }
      }
    } catch (error) {
      console.error("Bulk download failed:", error);
    } finally {
      setDownloadingAll(false);
    }
  };

  if (purchasesLoading) {
    return (
      <div className="bg-white rounded-xl p-6 border-gray-300 border">
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mb-4" />
          <p className="text-gray-500">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 border-gray-300 border">
      {/* Header with filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="font-heading font-bold text-xl">Order History</h2>
          {allOrders.length > 0 && (
            <Badge className="bg-blue-100 text-blue-700 border-0 font-semibold px-3 py-1">
              {allOrders.length} order{allOrders.length !== 1 ? "s" : ""}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Date filters */}
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
            <Filter className="w-4 h-4 text-gray-500 ml-2" />
            {(["all", "30days", "90days", "year"] as DateFilter[]).map(
              (filter) => (
                <button
                  key={filter}
                  onClick={() => handleDateFilterChange(filter)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    dateFilter === filter
                      ? "bg-white text-[#070707] shadow-sm"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {filter === "all"
                    ? "All Time"
                    : filter === "30days"
                      ? "30 Days"
                      : filter === "90days"
                        ? "90 Days"
                        : "1 Year"}
                </button>
              )
            )}
          </div>

          {/* Bulk download */}
          {purchases.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleBulkDownload}
              disabled={downloadingAll}
              className="flex items-center gap-2"
            >
              {downloadingAll ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Archive className="w-4 h-4" />
              )}
              Download All
            </Button>
          )}
        </div>
      </div>

      {purchases.length === 0 ? (
        <div className="text-center py-12">
          <ShoppingBag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
            No Orders Yet
          </h3>
          <p className="text-gray-500 mb-6">
            Your order history will appear here after your first purchase.
          </p>
          <Link href="/shop">
            <Button className="bg-[#CB0000] hover:bg-purple-600 text-white">
              Start Shopping
            </Button>
          </Link>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-12">
          <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="font-heading font-bold text-xl text-gray-900 mb-2">
            No Orders in This Period
          </h3>
          <p className="text-gray-500 mb-6">
            No orders found for the selected time period.
          </p>
          <Button
            variant="outline"
            onClick={() => handleDateFilterChange("all")}
          >
            View All Orders
          </Button>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {paginatedOrders.map(({ orderId, items, total }) => (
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
                        {new Date(items[0].purchasedAt).toLocaleDateString(
                          "en-US",
                          {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          }
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex items-center gap-3">
                    <div>
                      <Badge className="bg-green-100 text-green-700 border-0 font-semibold">
                        Completed
                      </Badge>
                      <p className="text-sm font-semibold text-[#070707] mt-1">
                        ${total.toFixed(2)}
                      </p>
                    </div>
                    <Link href={`/account/orders/${orderId}`}>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                      >
                        <Eye className="w-4 h-4" />
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
                {/* Order Items */}
                <div className="divide-y divide-gray-100">
                  {items.map((item, idx) => (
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
                          onDownload(
                            item.productId,
                            item.downloadUrl,
                            item.productName
                          )
                        }
                        disabled={downloadingId === item.productId}
                        className="text-[#CB0000] hover:text-purple-600 hover:bg-transparent"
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              <p className="text-sm text-gray-500">
                Page {currentPage} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                >
                  <ChevronLeft className="w-4 h-4" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage >= totalPages}
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
