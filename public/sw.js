// Service Worker for PWA functionality
// Handles caching, push notifications, and offline support

const STATIC_CACHE = "zh-static-v1";
const DYNAMIC_CACHE = "zh-dynamic-v1";

// Assets to cache immediately on install
const STATIC_ASSETS = [
  "/",
  "/manifest.json",
  "/icon-192x192.png",
  "/icon-512x512.png",
  "/Logo.png",
];

// Install event - cache static assets
self.addEventListener("install", function (event) {
  console.log("[SW] Installing service worker...");
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then(function (cache) {
        console.log("[SW] Caching static assets");
        return cache.addAll(STATIC_ASSETS);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

// Activate event - clean up old caches
self.addEventListener("activate", function (event) {
  console.log("[SW] Activating service worker...");
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key !== STATIC_CACHE && key !== DYNAMIC_CACHE;
            })
            .map(function (key) {
              console.log("[SW] Removing old cache:", key);
              return caches.delete(key);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener("fetch", function (event) {
  var request = event.request;
  var url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== "GET") return;

  // Skip external requests
  if (url.origin !== self.location.origin) return;

  // Skip API and admin routes
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/admin"))
    return;

  // Cache-first for static assets
  if (url.pathname.match(/\.(js|css|png|jpg|jpeg|gif|svg|webp|woff2|woff)$/)) {
    event.respondWith(
      caches.match(request).then(function (cached) {
        if (cached) return cached;

        return fetch(request).then(function (response) {
          var clone = response.clone();
          caches.open(DYNAMIC_CACHE).then(function (cache) {
            cache.put(request, clone);
          });
          return response;
        });
      })
    );
    return;
  }

  // Network-first for HTML pages with cache fallback
  if (
    request.headers.get("accept") &&
    request.headers.get("accept").includes("text/html")
  ) {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          var clone = response.clone();
          caches.open(DYNAMIC_CACHE).then(function (cache) {
            cache.put(request, clone);
          });
          return response;
        })
        .catch(function () {
          return caches.match(request);
        })
    );
    return;
  }
});

// Push notification event
self.addEventListener("push", function (event) {
  if (!event.data) return;

  var data = event.data.json();

  var options = {
    body: data.body || data.message,
    icon: "/icon-192x192.png",
    badge: "/icon-192x192.png",
    vibrate: [100, 50, 100],
    data: {
      url: data.url || data.link || "/",
      notificationId: data.notificationId,
    },
    actions: [
      { action: "open", title: "View" },
      { action: "close", title: "Dismiss" },
    ],
    tag: data.tag || "default",
    renotify: true,
    requireInteraction: data.requireInteraction || false,
  };

  event.waitUntil(
    self.registration.showNotification(data.title || "Default Title", options)
  );
});

// Notification click event
self.addEventListener("notificationclick", function (event) {
  event.notification.close();

  if (event.action === "close") return;

  var urlToOpen = event.notification.data ? event.notification.data.url : "/";

  event.waitUntil(
    clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then(function (clientList) {
        for (var i = 0; i < clientList.length; i++) {
          var client = clientList[i];
          if (client.url === urlToOpen && "focus" in client) {
            return client.focus();
          }
        }
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// Handle push subscription change
self.addEventListener("pushsubscriptionchange", function (event) {
  event.waitUntil(
    self.registration.pushManager
      .subscribe({ userVisibleOnly: true })
      .then(function (subscription) {
        return fetch("/api/notifications/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription),
        });
      })
  );
});
