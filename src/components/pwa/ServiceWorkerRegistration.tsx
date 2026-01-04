"use client";

import { useEffect, useState } from "react";

export function ServiceWorkerRegistration() {
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }

    const isDev = process.env.NODE_ENV === "development";

    if (isDev) {
      // In development, unregister any existing service workers
      // to avoid caching issues
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        registrations.forEach((reg) => {
          reg.unregister();
          console.log("[PWA] Service Worker unregistered (dev mode)");
        });
      });
      // Also clear caches
      caches.keys().then((keys) => {
        keys.forEach((key) => {
          caches.delete(key);
          console.log("[PWA] Cache cleared (dev mode):", key);
        });
      });
      return;
    }

    // Production: Register service worker
    navigator.serviceWorker
      .register("/sw.js")
      .then((reg) => {
        console.log("[PWA] Service Worker registered:", reg.scope);
        setRegistration(reg);

        // Check for updates periodically
        setInterval(
          () => {
            reg.update();
          },
          60 * 60 * 1000
        ); // Check every hour
      })
      .catch((error) => {
        console.error("[PWA] Service Worker registration failed:", error);
      });

    // Handle controller change (update available)
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      console.log("[PWA] New service worker activated");
    });
  }, []);

  // Expose registration for other components
  useEffect(() => {
    if (registration) {
      (
        window as unknown as { swRegistration?: ServiceWorkerRegistration }
      ).swRegistration = registration;
    }
  }, [registration]);

  return null;
}

// Hook to get service worker registration
export function useServiceWorker() {
  const [registration, setRegistration] =
    useState<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.ready.then(setRegistration);
    }
  }, []);

  return registration;
}
