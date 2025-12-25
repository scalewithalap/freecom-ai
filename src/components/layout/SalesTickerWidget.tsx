"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { ShoppingBag, X } from "lucide-react";

interface TickerNotification {
  id: string;
  location: string;
  product_name: string;
  image_url: string | null;
  slug: string | null;
  item_type: "product" | "bundle";
  is_real: boolean;
  timestamp: string;
}

interface TickerSettings {
  enabled: boolean;
  notifications: TickerNotification[];
  intervalSeconds: number;
  displayDurationSeconds: number;
  position: string;
  animationStyle: string;
  maxNotificationsPerSession: number;
  hideOnMobile: boolean;
  hideOnProductPage: boolean;
}

const defaultSettings: TickerSettings = {
  enabled: true,
  notifications: [],
  intervalSeconds: 6,
  displayDurationSeconds: 4,
  position: "bottom-left",
  animationStyle: "slide",
  maxNotificationsPerSession: 20,
  hideOnMobile: false,
  hideOnProductPage: false,
};

export function SalesTickerWidget() {
  const pathname = usePathname();
  const [data, setData] = useState<TickerSettings>(defaultSettings);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Fetch ticker data
  useEffect(() => {
    const fetchTickerData = async () => {
      try {
        // Add cache-busting to prevent stale data
        const res = await fetch(`/api/sales-ticker?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const tickerData = await res.json();
          console.log("[SalesTickerWidget] Received settings:", {
            intervalSeconds: tickerData.intervalSeconds,
            displayDurationSeconds: tickerData.displayDurationSeconds,
            maxNotificationsPerSession: tickerData.maxNotificationsPerSession,
            position: tickerData.position,
          });
          setData({
            enabled: tickerData.enabled ?? true,
            notifications: tickerData.notifications ?? [],
            intervalSeconds: tickerData.intervalSeconds ?? 6,
            displayDurationSeconds: tickerData.displayDurationSeconds ?? 4,
            position: tickerData.position ?? "bottom-left",
            animationStyle: tickerData.animationStyle ?? "slide",
            maxNotificationsPerSession:
              tickerData.maxNotificationsPerSession ?? 20,
            hideOnMobile: tickerData.hideOnMobile ?? false,
            hideOnProductPage: tickerData.hideOnProductPage ?? false,
          });
        }
      } catch (error) {
        console.error("Error fetching ticker data:", error);
      }
    };

    fetchTickerData();

    // Refresh data every 5 minutes
    const refreshInterval = setInterval(fetchTickerData, 5 * 60 * 1000);
    return () => clearInterval(refreshInterval);
  }, []);

  // Use refs to track state without causing re-renders
  const notificationCountRef = useRef(0);
  const isShowingRef = useRef(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const showNextRef = useRef<() => void>(() => {});

  // Show next notification with proper sequential timing
  const showNextNotification = useCallback(() => {
    if (!data.notifications?.length || isDismissed || isShowingRef.current)
      return;

    // Check if max notifications per session reached
    if (
      data.maxNotificationsPerSession > 0 &&
      notificationCountRef.current >= data.maxNotificationsPerSession
    ) {
      return;
    }

    isShowingRef.current = true;
    notificationCountRef.current += 1;
    setIsAnimating(true);
    setIsVisible(true);

    const displayDuration = (data.displayDurationSeconds || 4) * 1000;
    const intervalDuration = (data.intervalSeconds || 6) * 1000;

    // After display duration, start hide animation
    timeoutRef.current = setTimeout(() => {
      setIsAnimating(false);

      // After hide animation (300ms), hide completely and wait for interval
      timeoutRef.current = setTimeout(() => {
        setIsVisible(false);
        setCurrentIndex((prev) => (prev + 1) % data.notifications.length);
        isShowingRef.current = false;

        // After interval duration, show next notification (use ref for recursive call)
        timeoutRef.current = setTimeout(() => {
          showNextRef.current();
        }, intervalDuration);
      }, 300);
    }, displayDuration);
  }, [data, isDismissed]);

  // Keep the ref updated with the latest function
  useEffect(() => {
    showNextRef.current = showNextNotification;
  }, [showNextNotification]);

  // Start the notification cycle
  useEffect(() => {
    if (!data.enabled || !data.notifications?.length || isDismissed) return;

    // Reset refs when data changes
    notificationCountRef.current = 0;
    isShowingRef.current = false;

    // Initial delay before first notification (3 seconds)
    const initialDelay = setTimeout(() => {
      showNextNotification();
    }, 3000);

    return () => {
      clearTimeout(initialDelay);
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [
    data.enabled,
    data.notifications?.length,
    isDismissed,
    showNextNotification,
  ]);

  // Check if should hide based on route or settings
  const isProductPage = pathname?.startsWith("/product/");
  const isAdminPage = pathname?.startsWith("/admin");
  const isCheckoutPage = pathname?.startsWith("/checkout");
  const isAuthPage =
    pathname?.startsWith("/sign-in") ||
    pathname?.startsWith("/sign-up") ||
    pathname?.startsWith("/login");

  // Always hide on admin, checkout, and auth pages
  if (isAdminPage || isCheckoutPage || isAuthPage) {
    return null;
  }

  const shouldHide =
    !data.enabled ||
    !data.notifications?.length ||
    isDismissed ||
    (data.hideOnMobile && isMobile) ||
    (data.hideOnProductPage && isProductPage);

  if (shouldHide) {
    return null;
  }

  const currentNotification = data.notifications[currentIndex];
  if (!currentNotification) return null;

  // Position classes
  const positionClasses: Record<string, string> = {
    "bottom-left": "bottom-4 left-4",
    "bottom-right": "bottom-4 right-4",
    "top-left": "top-24 left-4",
    "top-right": "top-24 right-4",
  };

  // Animation classes
  const getAnimationClasses = () => {
    const baseHidden = "opacity-0 pointer-events-none";
    const baseVisible = "opacity-100";

    if (!isVisible || !isAnimating) {
      switch (data.animationStyle) {
        case "slide":
          return `${baseHidden} ${data.position.includes("bottom") ? "translate-y-4" : "-translate-y-4"}`;
        case "bounce":
          return `${baseHidden} scale-75`;
        case "fade":
        default:
          return baseHidden;
      }
    }

    switch (data.animationStyle) {
      case "slide":
        return `${baseVisible} translate-y-0`;
      case "bounce":
        return `${baseVisible} scale-100 animate-bounce-once`;
      case "fade":
      default:
        return baseVisible;
    }
  };

  const displayDuration = (data.displayDurationSeconds || 4) * 1000;

  return (
    <div
      className={`fixed ${positionClasses[data.position] || positionClasses["bottom-left"]} z-50 transition-all duration-300 ease-out ${getAnimationClasses()}`}
    >
      <div className="bg-white rounded-xl shadow-2xl border border-gray-100 p-4 max-w-sm relative overflow-hidden group">
        {/* Animated gradient border */}
        <div className="absolute inset-0 bg-linear-to-r from-[#CB0000] via-[#6900FF] to-[#CB0000] opacity-10 rounded-xl" />

        {/* Close button */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setIsDismissed(true);
          }}
          className="absolute top-2 right-2 text-gray-400 hover:text-gray-600 transition-colors opacity-0 group-hover:opacity-100 z-10"
          aria-label="Dismiss notifications"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Clickable content wrapper */}
        <a
          href={
            currentNotification.slug
              ? currentNotification.item_type === "bundle"
                ? `/bundles/${currentNotification.slug}`
                : `/product/${currentNotification.slug}`
              : "#"
          }
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-start gap-3 relative cursor-pointer"
          aria-label={`View ${currentNotification.product_name}`}
          onClick={(e) => {
            if (!currentNotification.slug) {
              e.preventDefault();
            }
          }}
        >
          {/* Product/Bundle Image or Fallback Icon */}
          {currentNotification.image_url ? (
            <div className="w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-gray-100">
              <Image
                src={currentNotification.image_url}
                alt={currentNotification.product_name}
                width={48}
                height={48}
                className="w-full h-full object-cover"
                unoptimized
              />
            </div>
          ) : (
            <div className="w-12 h-12 bg-linear-to-br from-[#CB0000] to-[#6900FF] rounded-lg flex items-center justify-center shrink-0">
              <ShoppingBag className="w-6 h-6 text-white" />
            </div>
          )}

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-800 leading-snug">
              <span className="text-gray-500">Someone in</span>{" "}
              <span className="font-semibold text-[#070707]">
                {currentNotification.location}
              </span>{" "}
              <span className="text-gray-500">just purchased</span>
            </p>
            <p className="font-bold text-[#CB0000] truncate mt-0.5 hover:underline">
              {currentNotification.product_name}
            </p>
            <p className="text-xs text-gray-400 mt-1">
              {getTimeAgo(currentNotification.timestamp)}
            </p>
          </div>
        </a>

        {/* Progress bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-100">
          <div
            className="h-full bg-linear-to-r from-[#CB0000] to-[#6900FF] transition-all ease-linear"
            style={{
              width: isAnimating ? "0%" : "100%",
              transitionDuration: isAnimating ? `${displayDuration}ms` : "0ms",
            }}
          />
        </div>
      </div>
    </div>
  );
}

// Helper function to get relative time
function getTimeAgo(timestamp: string): string {
  const now = new Date();
  const date = new Date(timestamp);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  if (seconds < 120) return "1 minute ago";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} minutes ago`;
  if (seconds < 7200) return "1 hour ago";
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
  return "Recently";
}
