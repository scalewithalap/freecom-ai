"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";

interface ViewerCountProps {
  productId?: string;
  bundleId?: string;
  className?: string;
}

export function ViewerCount({
  productId,
  bundleId,
  className = "",
}: ViewerCountProps) {
  const [viewerCount, setViewerCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const pageType = productId ? "product" : bundleId ? "bundle" : null;
    const pageId = productId || bundleId;

    if (!pageType || !pageId) {
      setLoading(false);
      return;
    }

    // Track view and get current count
    const trackView = async () => {
      try {
        const res = await fetch("/api/analytics/viewers", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pageType, pageId }),
        });

        if (res.ok) {
          const data = await res.json();
          setViewerCount(data.count || 0);
        }
      } catch (error) {
        console.error("Failed to track view:", error);
      } finally {
        setLoading(false);
      }
    };

    trackView();

    // Poll for updates every 30 seconds
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/analytics/viewers?pageType=${pageType}&pageId=${pageId}`
        );
        if (res.ok) {
          const data = await res.json();
          setViewerCount(data.count || 0);
        }
      } catch (error) {
        console.error("Failed to fetch viewer count:", error);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [productId, bundleId]);

  // Don't show if less than 2 viewers
  if (loading || viewerCount < 2) {
    return null;
  }

  return (
    <div
      className={`inline-flex items-center gap-2 text-sm text-gray-600 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full ${className}`}
    >
      <Eye className="w-4 h-4 text-amber-600 animate-pulse" />
      <span>
        <strong className="text-amber-700">{viewerCount}</strong>{" "}
        {viewerCount === 1 ? "person is" : "people are"} viewing this right now
      </span>
    </div>
  );
}
