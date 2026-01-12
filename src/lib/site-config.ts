/**
 * Site Configuration
 *
 * Centralized configuration for site branding, URLs, and settings.
 * ALL brand-related values should be read from this file.
 *
 * WHITE-LABEL READY: All values are environment-driven with sensible defaults.
 * Buyers should configure these values via environment variables.
 */

// =============================================================================
// CORE SITE IDENTITY
// =============================================================================

// Site URL from environment or default (REQUIRED for production)
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const normalizedUrl = SITE_URL.replace(/\/$/, "");

// Site name - appears in headers, emails, copyright, etc.
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "Digital Store";

// Site tagline/slogan
const SITE_TAGLINE =
  process.env.NEXT_PUBLIC_SITE_TAGLINE || "Premium Digital Products";

// Site description for SEO
const SITE_DESCRIPTION =
  process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
  "Discover premium digital products, templates, and tools to grow your business.";

// =============================================================================
// BRANDING CONFIGURATION
// =============================================================================

export const siteConfig = {
  // Core Identity
  url: normalizedUrl,
  name: SITE_NAME,
  tagline: SITE_TAGLINE,
  description: SITE_DESCRIPTION,

  // Legal entity name (for copyright, terms, etc.)
  legalName: process.env.NEXT_PUBLIC_LEGAL_NAME || SITE_NAME,

  // Copyright text
  copyright: {
    text:
      process.env.NEXT_PUBLIC_COPYRIGHT_TEXT ||
      `Copyright © ${new Date().getFullYear()} ${SITE_NAME}.`,
    tagline:
      process.env.NEXT_PUBLIC_COPYRIGHT_TAGLINE || " All rights reserved.",
  },

  // Team/brand signature for emails
  teamName: process.env.NEXT_PUBLIC_TEAM_NAME || `The ${SITE_NAME} Team`,

  // Page URLs
  pages: {
    home: normalizedUrl,
    shop: `${normalizedUrl}/shop`,
    cart: `${normalizedUrl}/cart`,
    account: `${normalizedUrl}/account`,
    contact: `${normalizedUrl}/contact`,
    subscribe: `${normalizedUrl}/subscribe`,
    unsubscribe: `${normalizedUrl}/unsubscribe`,
    pricing: `${normalizedUrl}/pricing`,
    about: `${normalizedUrl}/about`,
    faq: `${normalizedUrl}/faq`,
    blog: `${normalizedUrl}/blog`,
    affiliate: `${normalizedUrl}/affiliate`,
    privacy: `${normalizedUrl}/legal/privacy`,
    terms: `${normalizedUrl}/legal/terms`,
    refund: `${normalizedUrl}/legal/refund-policy`,
  },

  // Asset URLs
  assets: {
    logo: `${normalizedUrl}/Logo.png`,
    logoSmall: `${normalizedUrl}/icon-512x512.png`,
    favicon: `${normalizedUrl}/icon-512x512.png`,
    socialAvatar: `${normalizedUrl}/icon-512x512.png`,
    ogImage: `${normalizedUrl}/og-image.png`,
  },

  // Email configuration
  email: {
    // From address for transactional emails
    from:
      process.env.EMAIL_FROM ||
      `${SITE_NAME} <noreply@${new URL(normalizedUrl).hostname}>`,
    // Display name in emails
    fromName: process.env.EMAIL_FROM_NAME || SITE_NAME,
    // Reply-to address
    replyTo:
      process.env.EMAIL_REPLY_TO ||
      `contact@${new URL(normalizedUrl).hostname}`,
    // Support email (shown to customers)
    support:
      process.env.SUPPORT_EMAIL || `support@${new URL(normalizedUrl).hostname}`,
    // Sales email
    sales:
      process.env.SALES_EMAIL || `sales@${new URL(normalizedUrl).hostname}`,
    // Privacy email
    privacy:
      process.env.PRIVACY_EMAIL || `privacy@${new URL(normalizedUrl).hostname}`,
  },

  // Social media links (empty string = not configured/hide)
  social: {
    facebook: process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK || "",
    instagram: process.env.NEXT_PUBLIC_SOCIAL_INSTAGRAM || "",
    twitter: process.env.NEXT_PUBLIC_SOCIAL_TWITTER || "",
    x: process.env.NEXT_PUBLIC_SOCIAL_X || "",
    threads: process.env.NEXT_PUBLIC_SOCIAL_THREADS || "",
    linkedin: process.env.NEXT_PUBLIC_SOCIAL_LINKEDIN || "",
    youtube: process.env.NEXT_PUBLIC_SOCIAL_YOUTUBE || "",
    tiktok: process.env.NEXT_PUBLIC_SOCIAL_TIKTOK || "",
    discord: process.env.NEXT_PUBLIC_SOCIAL_DISCORD || "",
  },

  // SEO defaults
  seo: {
    titleTemplate: `%s | ${SITE_NAME}`,
    defaultTitle: SITE_NAME,
    description: SITE_DESCRIPTION,
    keywords:
      process.env.NEXT_PUBLIC_SEO_KEYWORDS ||
      "",
    author: process.env.NEXT_PUBLIC_SEO_AUTHOR || SITE_NAME,
  },

  // Misc branding text
  branding: {
    // Newsletter section
    newsletterTitle:
      process.env.NEXT_PUBLIC_NEWSLETTER_TITLE ||
      `Subscribe to the ${SITE_NAME} Newsletter`,
    newsletterDescription:
      process.env.NEXT_PUBLIC_NEWSLETTER_DESC ||
      "Get the latest updates, tips, and exclusive offers delivered to your inbox.",

    // AI Chat widget
    aiChatName: process.env.NEXT_PUBLIC_AI_CHAT_NAME || "AI Assistant",
    aiChatTagline:
      process.env.NEXT_PUBLIC_AI_CHAT_TAGLINE || `Online • ${SITE_NAME}`,
    aiChatDisclaimer:
      process.env.NEXT_PUBLIC_AI_CHAT_DISCLAIMER ||
      `AI can make mistakes. Built with ❤️ by ${SITE_NAME}.`,

    // Review response attribution
    reviewResponseFrom:
      process.env.NEXT_PUBLIC_REVIEW_RESPONSE_FROM ||
      `Response from ${SITE_NAME}`,

    // Trust badges
    customerTrustText:
      process.env.NEXT_PUBLIC_CUSTOMER_TRUST_TEXT || `trust ${SITE_NAME}`,
  },

  // Feature flags (can be extended)
  features: {
    showBetaBadge: process.env.NEXT_PUBLIC_SHOW_BETA_BADGE === "true",
    showSocialLinks: true,
    showNewsletter: true,
  },
} as const;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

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

/**
 * Get active social links (filters out empty ones)
 */
export function getActiveSocialLinks(): Array<{
  platform: string;
  url: string;
}> {
  return Object.entries(siteConfig.social)
    .filter(([, url]) => url && url.length > 0)
    .map(([platform, url]) => ({ platform, url }));
}

/**
 * Check if a social platform is configured
 */
export function hasSocialLink(
  platform: keyof typeof siteConfig.social
): boolean {
  return Boolean(siteConfig.social[platform]);
}

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type SiteConfig = typeof siteConfig;
export type SocialPlatform = keyof typeof siteConfig.social;
