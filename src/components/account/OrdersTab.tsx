"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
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
  Layers,
  FileType,
  Tag,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useDateTime } from "@/hooks/useDateTime";

interface Purchase {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  productImage: string;
  productDescription: string;
  productCategory?: string;
  productCategoryLabel?: string;
  productFormat?: string;
  productFormatLabel?: string;
  bundleId?: string | null;
  bundleName?: string | null;
  bundleSlug?: string | null;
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

  // Date formatting hook
  const { formatDate } = useDateTime();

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
      // Check if any item is part of a bundle
      hasBundle: items.some((item) => item.bundleId),
      bundleInfo: items.find((item) => item.bundleId)
        ? {
            name: items.find((item) => item.bundleId)?.bundleName,
            slug: items.find((item) => item.bundleId)?.bundleSlug,
          }
        : null,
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
        if (data.downloads && Array.isArray(data.downloads)) {
          for (const download of data.downloads) {
            if (download.downloadUrl) {
              const productName =
                download.productName ||
                productNameMap.get(download.productId) ||
                "download";

              try {
                const fileResponse = await fetch(download.downloadUrl);
                if (fileResponse.ok) {
                  const blob = await fileResponse.blob();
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
                    else if (contentType.includes("epub")) extension = ".epub";
                  }

                  const sanitizedName = productName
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

                  await new Promise((resolve) => setTimeout(resolve, 500));
                } else {
                  window.open(download.downloadUrl, "_blank");
                }
              } catch {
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
      <div className="glass-content-card p-6">
        <div className="flex flex-col items-center justify-center py-12">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin mb-4" />
          <p className="text-gray-500">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-content-card p-6">
      {/* Header with filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <h2 className="font-heading font-bold text-xl text-zh-headline">
            Order History
          </h2>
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
                      ? "bg-white text-zh-headline shadow-sm"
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
            <Button className="bg-zh-primary hover:bg-purple-600 text-white">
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
          <div className="space-y-6">
            {paginatedOrders.map(
              ({ orderId, items, total, hasBundle, bundleInfo }) => (
                <div
                  key={orderId}
                  className="border border-gray-200 rounded-xl overflow-hidden hover:border-gray-300 transition-colors"
                >
                  {/* Order Header */}
                  <div className="bg-gray-50 px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-zh-headline">
                            Order #{orderId}
                            <Badge className="bg-green-100 ml-2 text-green-700 border border-green-300 font-semibold">
                              Completed
                            </Badge>
                          </p>
                          {hasBundle && bundleInfo && (
                            <Badge className="bg-purple-100 text-purple-600 border-0 text-xs">
                              <Layers className="w-3 h-3 mr-1" />
                              Bundle
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 flex items-center gap-1 mt-1">
                          <Calendar className="w-3 h-3" />
                          Purchase Date: {formatDate(items[0].purchasedAt)}
                          <span className="mx-1">•</span>
                          <span>
                            {items.length} item{items.length !== 1 ? "s" : ""}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-lg font-bold text-zh-primary mt-1">
                          Total: ${total.toFixed(2)}
                        </p>
                      </div>
                      <Link href={`/account/orders/${orderId}`}>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex items-center gap-1"
                        >
                          <Eye className="w-4 h-4" />
                          Order Details
                        </Button>
                      </Link>
                    </div>
                  </div>

                  {/* Order Items - Enhanced with images and details */}
                  <div className="divide-y divide-gray-100">
                    {items.map((item, idx) => {
                      return (
                        <div
                          key={idx}
                          className="p-4 flex items-start gap-4 hover:bg-gray-50/50 transition-colors"
                        >
                          {/* Product Image */}
                          <Link
                            href={`/product/${item.productSlug}`}
                            className="shrink-0"
                          >
                            <div className="relative w-25 h-25 rounded-lg overflow-hidden border border-zh-primary/30 group">
                              {item.productImage ? (
                                <Image
                                  src={item.productImage}
                                  alt={item.productName}
                                  fill
                                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center">
                                  <Package className="w-8 h-8 text-gray-300" />
                                </div>
                              )}
                            </div>
                          </Link>

                          {/* Product Details */}
                          <div className="flex-1 min-w-0">
                            <Link href={`/product/${item.productSlug}`}>
                              <span className="-mt-1.25 text-zh-headline hover:text-zh-primary transition-colors line-clamp-1">
                                <span className="text-lg font-bold">
                                  {item.productName}
                                </span>{" "}
                                <span className="font-semibold text-md">
                                  (${item.price.toFixed(2)})
                                </span>
                              </span>

                              {item.productDescription && (
                                <span className="text-sm text-gray-600 line-clamp-2 mt-0.5 max-w-3xl">
                                  {item.productDescription}
                                </span>
                              )}
                            </Link>

                            {/* Category and Format Badges */}
                            <div className="flex items-center gap-2 mt-2 flex-wrap">
                              {item.productCategoryLabel && (
                                <Badge
                                  className={`py-0.5 px-2.5 text-sm font-medium`}
                                >
                                  <Tag className="w-3 h-3 mr-0.5" />
                                  {item.productCategoryLabel}
                                </Badge>
                              )}
                              {item.productFormatLabel && (
                                <Badge
                                  className={`py-0.5 px-2.5 bg-purple-600 text-sm font-medium`}
                                >
                                  <FileType className="w-3 h-3 mr-0.5" />
                                  {item.productFormatLabel}
                                </Badge>
                              )}
                              {item.bundleName && (
                                <Link href={`/bundles/${item.bundleSlug}`}>
                                  <Badge className="bg-purple-50 text-purple-600 border border-purple-200 text-xs font-medium hover:bg-purple-100 transition-colors cursor-pointer">
                                    <Layers className="w-3 h-3 mr-1" />
                                    Part of: {item.bundleName}
                                  </Badge>
                                </Link>
                              )}
                            </div>
                          </div>

                          {/* Download */}
                          <div className="flex items-center flex-col gap-3 shrink-0">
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
                              className="hover:bg-zh-primary-hover hover:text-white font-semibold text-white bg-zh-primary"
                            >
                              {downloadingId === item.productId ? (
                                <span className="flex items-center gap-1.5">
                                  <Loader2 className="w-5 h-5 animate-spin" />
                                  Downloading...
                                </span>
                              ) : (
                                <span className="flex items-center gap-1.5">
                                  <Download className="w-5 h-5" /> Download
                                </span>
                              )}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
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
