/**
 * Email URL Helper
 *
 * Centralized URL generator for email templates.
 * Uses site-config for base URL but provides email-specific helpers.
 */

import { siteConfig, buildUrl } from "@/lib/site-config";

// Re-export site config for convenience
export const emailConfig = {
  // Base site URL
  siteUrl: siteConfig.url,
  siteName: siteConfig.name,

  // Common page URLs
  home: siteConfig.pages.home,
  shop: siteConfig.pages.shop,
  cart: siteConfig.pages.cart,
  account: siteConfig.pages.account,
  contact: siteConfig.pages.contact,
  subscribe: siteConfig.pages.subscribe,
  unsubscribe: siteConfig.pages.unsubscribe,

  // Assets
  logoUrl: siteConfig.assets.logo,

  // Email settings
  fromAddress: siteConfig.email.from,
  replyTo: siteConfig.email.replyTo,
  supportEmail: siteConfig.email.support,
};

/**
 * Generate a product URL
 */
export function getProductUrl(productSlug: string): string {
  return buildUrl(`/shop/${productSlug}`);
}

/**
 * Generate a cart URL with optional items
 */
export function getCartUrl(items?: string[]): string {
  if (items && items.length > 0) {
    return buildUrl(`/cart?items=${items.join(",")}`);
  }
  return emailConfig.cart;
}

/**
 * Generate a checkout URL
 */
export function getCheckoutUrl(): string {
  return buildUrl("/checkout");
}

/**
 * Generate an unsubscribe URL with email token
 */
export function getUnsubscribeUrl(email?: string, token?: string): string {
  if (email && token) {
    return buildUrl(
      `/unsubscribe?email=${encodeURIComponent(email)}&token=${token}`
    );
  }
  return emailConfig.unsubscribe;
}

/**
 * Generate an account URL with optional section
 */
export function getAccountUrl(section?: string): string {
  if (section) {
    return buildUrl(`/account/${section}`);
  }
  return emailConfig.account;
}

/**
 * Generate an order details URL
 */
export function getOrderUrl(orderId: string): string {
  return buildUrl(`/account/orders/${orderId}`);
}

/**
 * Generate a download URL for a purchase
 */
export function getDownloadUrl(purchaseId?: string): string {
  if (purchaseId) {
    return buildUrl(`/account?download=${purchaseId}`);
  }
  return emailConfig.account;
}

/**
 * Generate a review URL for a product
 */
export function getReviewUrl(productId: string): string {
  return buildUrl(`/shop/${productId}#reviews`);
}

/**
 * Generate a blog post URL
 */
export function getBlogPostUrl(slug: string): string {
  return buildUrl(`/blog/${slug}`);
}

/**
 * Generate a referral/affiliate URL
 */
export function getReferralUrl(code: string): string {
  return buildUrl(`/?ref=${code}`);
}
