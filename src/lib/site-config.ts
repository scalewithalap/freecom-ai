/**
 * ==============================================================================
 * SITE BRANDING CONFIGURATION
 * ==============================================================================
 *
 * 🎨 Edit this file to customize your store's branding.
 * This is the ONLY file you need to modify for branding. All brand-related
 * values are read from this file throughout the application.
 *
 * For infrastructure settings (database, payments, auth), see: .env.local
 */

// =============================================================================
// 📍 STEP 1: SITE IDENTITY (Required)
// =============================================================================

/**
 * Your store's URL (without trailing slash)
 * Examples: "https://mystore.com", "https://shop.mybrand.co"
 * Don't remove the process.env.NEXT_PUBLIC_SITE_URL part.
 */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

/**
 * Your store/brand name
 * Appears in: headers, emails, copyright, SEO titles, etc.
 */
const SITE_NAME = "FreeCom AI";

/**
 * Short tagline/slogan for your store
 * Appears in: headers, meta descriptions
 */
const SITE_TAGLINE =
  "The Production-Ready Stack for AI, Commerce, and Subscriptions.";

/**
 * Full description of your store for SEO
 * Appears in: meta descriptions, OpenGraph tags
 */
const SITE_DESCRIPTION =
  "FreeCom AI is the ultimate infrastructure for launching your own AI SaaS and digital products marketplace (single-vendor) without writing a single line of code.";

/**
 * Legal entity name (for Terms of Service, privacy policy, etc.)
 * Leave same as SITE_NAME if you don't have a separate legal entity
 */
const LEGAL_NAME = SITE_NAME;

// =============================================================================
// 📧 STEP 2: EMAIL ADDRESSES
// =============================================================================

/**
 * Your domain (extracted from SITE_URL, or customize)
 * Used to generate default email addresses
 */
const DOMAIN = new URL(SITE_URL.replace(/\/$/, "")).hostname;

const EMAIL_CONFIG = {
  /** Support email shown to customers */
  support: `support@${DOMAIN}`,

  /** Sales/inquiry email */
  sales: `sales@${DOMAIN}`,

  /** Privacy-related requests */
  privacy: `privacy@${DOMAIN}`,

  /** General contact/reply-to email */
  contact: `contact@${DOMAIN}`,

  /** "From" address for transactional emails */
  from: `${SITE_NAME} <noreply@${DOMAIN}>`,

  /** Display name in email clients */
  fromName: SITE_NAME,
};

// =============================================================================
// 🌐 STEP 3: SOCIAL MEDIA (Optional - leave empty to hide)
// =============================================================================

const SOCIAL_LINKS = {
  facebook: "", // Facebook page link
  instagram: "", // Instagram page link
  x: "", // X.com (formerly Twitter)
  threads: "", // Threads page link
  linkedin: "", // LinkedIn page link
  youtube: "", // YouTube channel link
  tiktok: "", // TikTok page link
  discord: "", // Discord server link
};

// =============================================================================
// ✏️ STEP 4: BRANDING TEXT (Optional - customize messaging)
// =============================================================================

const BRANDING_TEXT = {
  /** Newsletter signup section */
  newsletterTitle: `Subscribe to the ${SITE_NAME} Newsletter`,
  newsletterDescription:
    "Get the latest updates, tips, and exclusive offers delivered to your inbox.",

  /** AI Chat widget */
  aiChatName: "AI Assistant",
  aiChatTagline: `Online • ${SITE_NAME}`,
  aiChatDisclaimer: `AI can make mistakes. Built with ❤️ by ${SITE_NAME}.`,

  /** Review response attribution */
  reviewResponseFrom: `Response from ${SITE_NAME}`,

  /** Social proof/trust text */
  customerTrustText: `trust ${SITE_NAME}`,

  /** Team signature for emails */
  teamName: `The ${SITE_NAME} Team`,

  /** Copyright text in footer */
  copyrightText: `Copyright © ${new Date().getFullYear()} ${SITE_NAME}.`,
  copyrightTagline: " All rights reserved.",
};

// =============================================================================
// 🔍 STEP 5: SEO SETTINGS (Optional)
// =============================================================================

const SEO_CONFIG = {
  /** Keywords for search engines (comma-separated) */
  keywords:
    "white-label ai saas platform, next.js saas boilerplate, self-hosted digital product store with subscriptions",

  /** Default author for content */
  author: `${SITE_NAME} Founder`,
};

// =============================================================================
// ⚙️ STEP 6: FEATURE FLAGS (Optional)
// =============================================================================

const FEATURE_FLAGS = {
  /** Show "BETA" badge in header */
  showBetaBadge: false,

  /** Show social media links in footer */
  showSocialLinks: true,

  /** Show newsletter signup section */
  showNewsletter: true,
};

// =============================================================================
// 📝 STEP 7: TYPOGRAPHY
// =============================================================================

/**
 * Font configuration for your store
 * These use Google Fonts. Browse options at: https://fonts.google.com
 *
 * Common heading fonts: "Host Grotesk", "Inter", "Poppins", "Ubuntu"
 * Common body fonts: "Manrope", "Roboto", "Montserrat", "DM Sans"
 */
const FONT_CONFIG = {
  /**
   * Heading font - used for titles, headers, and emphasis
   * Must match a Google Font name exactly
   */
  heading: {
    name: "Host Grotesk",
    weights: ["300", "400", "500", "600", "700"],
    variable: "--font-heading",
  },

  /**
   * Body font - used for paragraphs and general text
   * Must match a Google Font name exactly
   */
  body: {
    name: "Manrope",
    weights: ["300", "400", "500", "600", "700", "800"],
    variable: "--font-body",
  },
};

// =============================================================================
// 🚫 DO NOT EDIT BELOW THIS LINE
// The following code assembles everything into the siteConfig export
// =============================================================================

const normalizedUrl = SITE_URL.replace(/\/$/, "");

export const siteConfig = {
  // Core Identity
  url: normalizedUrl,
  name: SITE_NAME,
  tagline: SITE_TAGLINE,
  description: SITE_DESCRIPTION,
  legalName: LEGAL_NAME,

  // Copyright
  copyright: {
    text: BRANDING_TEXT.copyrightText,
    tagline: BRANDING_TEXT.copyrightTagline,
  },

  // Team signature
  teamName: BRANDING_TEXT.teamName,

  // Page URLs (auto-generated from SITE_URL)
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

  // Asset URLs (replace files in /public folder)
  assets: {
    logo: `${normalizedUrl}/logo.png`,
    logoSmall: `${normalizedUrl}/icon-512x512.png`,
    favicon: `${normalizedUrl}/icon-512x512.png`,
    socialAvatar: `${normalizedUrl}/icon-512x512.png`,
    ogImage: `${normalizedUrl}/og-image.png`,
  },

  // Email configuration
  email: {
    from: EMAIL_CONFIG.from,
    fromName: EMAIL_CONFIG.fromName,
    replyTo: EMAIL_CONFIG.contact,
    support: EMAIL_CONFIG.support,
    sales: EMAIL_CONFIG.sales,
    privacy: EMAIL_CONFIG.privacy,
  },

  // Social media links
  social: SOCIAL_LINKS,

  // SEO defaults
  seo: {
    titleTemplate: `%s | ${SITE_NAME}`,
    defaultTitle: SITE_NAME,
    description: SITE_DESCRIPTION,
    keywords: SEO_CONFIG.keywords,
    author: SEO_CONFIG.author,
  },

  // Branding text
  branding: {
    newsletterTitle: BRANDING_TEXT.newsletterTitle,
    newsletterDescription: BRANDING_TEXT.newsletterDescription,
    aiChatName: BRANDING_TEXT.aiChatName,
    aiChatTagline: BRANDING_TEXT.aiChatTagline,
    aiChatDisclaimer: BRANDING_TEXT.aiChatDisclaimer,
    reviewResponseFrom: BRANDING_TEXT.reviewResponseFrom,
    customerTrustText: BRANDING_TEXT.customerTrustText,
  },

  // Feature flags
  features: FEATURE_FLAGS,

  // Typography configuration
  fonts: FONT_CONFIG,
} as const;

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Helper to build full URLs from paths
 */
export function buildUrl(path: string): string {
  if (path.startsWith("http")) {
    return path;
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
  platform: keyof typeof siteConfig.social,
): boolean {
  return Boolean(siteConfig.social[platform]);
}

// =============================================================================
// TYPE EXPORTS
// =============================================================================

export type SiteConfig = typeof siteConfig;
export type SocialPlatform = keyof typeof siteConfig.social;
