/**
 * Site Configuration
 *
 * Centralized configuration for site URLs and branding.
 * Use this instead of hardcoding URLs throughout the application.
 */

// Site URL from environment or default
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://zeroheadache.co";

// Remove trailing slash if present
const normalizedUrl = SITE_URL.replace(/\/$/, "");

export const siteConfig = {
  // Core URLs
  url: normalizedUrl,
  name: "Zero Headache",

  // Page URLs
  pages: {
    home: normalizedUrl,
    shop: `${normalizedUrl}/shop`,
    cart: `${normalizedUrl}/cart`,
    account: `${normalizedUrl}/account`,
    contact: `${normalizedUrl}/contact`,
    subscribe: `${normalizedUrl}/subscribe`,
    unsubscribe: `${normalizedUrl}/unsubscribe`,
  },

  // Asset URLs
  assets: {
    logo: `${normalizedUrl}/logo.png`,
  },

  // Email configuration
  email: {
    from: process.env.EMAIL_FROM || `Zero Headache <contact@zeroheadache.co>`,
    replyTo: process.env.EMAIL_REPLY_TO || "contact@zeroheadache.co",
    support: process.env.SUPPORT_EMAIL || "contact@zeroheadache.co",
  },

  // Social links
  social: {
    facebook: "https://www.facebook.com/zeroheadache.co",
    instagram: "https://www.instagram.com/zeroheadache.co",
    threads: "https://www.threads.com/@zeroheadache.co",
    x: "https://www.x.com/zeroheadacheco",
  },
} as const;

/**
 * Helper to build full URLs from paths
 */
export function buildUrl(path: string): string {
  if (path.startsWith("http")) {
    return path; // Already a full URL
  }
  const cleanPath = path.startsWith("/") ? path : `/${path}`;
  return `${normalizedUrl}${cleanPath}`;
}

/**
 * Get download URL for an order item
 */
export function getDownloadUrl(orderItemId?: string): string {
  if (orderItemId) {
    return `${siteConfig.pages.account}?download=${orderItemId}`;
  }
  return siteConfig.pages.account;
}
