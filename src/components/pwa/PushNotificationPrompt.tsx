"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bell, BellOff, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServiceWorker } from "./ServiceWorkerRegistration";

interface PushNotificationPromptProps {
  onSubscribed?: (subscription: PushSubscription) => void;
}

export function PushNotificationPrompt({
  onSubscribed,
}: PushNotificationPromptProps) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | null>(
    null
  );
  const swRegistration = useServiceWorker();

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);

      // Check if already subscribed
      if (swRegistration) {
        swRegistration.pushManager.getSubscription().then((sub) => {
          setIsSubscribed(!!sub);
        });
      }

      // Show prompt after delay for new users
      const prompted = localStorage.getItem("push-notification-prompted");
      if (!prompted && Notification.permission === "default") {
        setTimeout(() => setShowPrompt(true), 15000);
      }
    }
  }, [swRegistration]);

  const handleSubscribe = useCallback(async () => {
    setIsLoading(true);
    try {
      // Request permission
      const perm = await Notification.requestPermission();
      setPermission(perm);

      if (perm !== "granted") {
        setShowPrompt(false);
        localStorage.setItem("push-notification-prompted", "true");
        return;
      }

      // If no service worker (dev mode), just accept the permission
      if (!swRegistration) {
        console.log(
          "[Push] Permission granted, but SW not available (dev mode)"
        );
        setShowPrompt(false);
        localStorage.setItem("push-notification-prompted", "true");
        // Show a test notification in dev
        if (process.env.NODE_ENV === "development") {
          new Notification("Notifications Enabled!", {
            body: "You'll receive notifications when service worker is active in production.",
            icon: "/icon-192x192.png",
          });
        }
        return;
      }

      // Get VAPID public key from server
      const keyRes = await fetch("/api/notifications/push/vapid-key");
      if (!keyRes.ok) throw new Error("Failed to get VAPID key");
      const { publicKey } = await keyRes.json();

      // Subscribe to push
      const subscription = await swRegistration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      // Send subscription to server
      const res = await fetch("/api/notifications/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription),
      });

      if (res.ok) {
        setIsSubscribed(true);
        onSubscribed?.(subscription);
      }
    } catch (error) {
      console.error("Push subscription error:", error);
    } finally {
      setIsLoading(false);
      setShowPrompt(false);
      localStorage.setItem("push-notification-prompted", "true");
    }
  }, [swRegistration, onSubscribed]);

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("push-notification-prompted", "true");
  };

  // Don't show if already subscribed or denied
  if (isSubscribed || permission === "denied") return null;

  return (
    <AnimatePresence>
      {showPrompt && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -100, opacity: 0 }}
          className="fixed top-20 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-40"
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/60 p-5 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-purple-600 to-(--zh-primary)" />

            <button
              onClick={handleDismiss}
              className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-4 h-4 text-gray-400" />
            </button>

            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-linear-to-br from-purple-600/10 to-(--zh-primary)/10 flex items-center justify-center shrink-0">
                <Bell className="w-6 h-6 text-purple-600" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-heading font-bold text-zh-headline">
                    Stay Updated
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-linear-to-r from-purple-600/10 to-(--zh-primary)/10 rounded-full text-xs font-medium text-purple-600">
                    <Sparkles className="w-3 h-3" />
                    New
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-4">
                  Get notified about sales, new products, and exclusive deals.
                </p>

                <div className="flex gap-2">
                  <Button
                    onClick={handleSubscribe}
                    disabled={isLoading}
                    className="flex-1 bg-linear-to-r from-purple-600 to-(--zh-primary) hover:opacity-90 text-white font-bold rounded-xl"
                  >
                    {isLoading ? "Enabling..." : "Enable Notifications"}
                  </Button>
                  <Button
                    onClick={handleDismiss}
                    variant="ghost"
                    className="px-3"
                  >
                    <BellOff className="w-4 h-4 text-gray-400" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

// Push notification toggle button for settings
export function PushNotificationToggle() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const swRegistration = useServiceWorker();

  useEffect(() => {
    if (swRegistration) {
      swRegistration.pushManager.getSubscription().then((sub) => {
        setIsSubscribed(!!sub);
      });
    }
  }, [swRegistration]);

  const handleToggle = async () => {
    if (!swRegistration) return;

    setIsLoading(true);
    try {
      if (isSubscribed) {
        // Unsubscribe
        const subscription = await swRegistration.pushManager.getSubscription();
        if (subscription) {
          await subscription.unsubscribe();
          await fetch("/api/notifications/push/unsubscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });
          setIsSubscribed(false);
        }
      } else {
        // Subscribe
        const perm = await Notification.requestPermission();
        if (perm !== "granted") return;

        const keyRes = await fetch("/api/notifications/push/vapid-key");
        const { publicKey } = await keyRes.json();

        const subscription = await swRegistration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });

        await fetch("/api/notifications/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription),
        });

        setIsSubscribed(true);
      }
    } catch (error) {
      console.error("Push toggle error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  if (typeof window === "undefined" || !("Notification" in window)) {
    return null;
  }

  return (
    <button
      onClick={handleToggle}
      disabled={isLoading}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
        isSubscribed
          ? "bg-green-100 text-green-700 hover:bg-green-200"
          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
      }`}
    >
      {isLoading ? (
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : isSubscribed ? (
        <Bell className="w-4 h-4" />
      ) : (
        <BellOff className="w-4 h-4" />
      )}
      <span className="text-sm font-medium">
        {isSubscribed ? "Notifications On" : "Enable Notifications"}
      </span>
    </button>
  );
}
