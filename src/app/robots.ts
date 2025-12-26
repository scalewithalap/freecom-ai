/**
 * Robots.txt Configuration
 *
 * Defines crawling rules for search engines.
 * Generated dynamically to ensure correct domain usage.
 */

import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://zeroheadache.co";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/shop",
          "/product",
          "/blog",
          "/about",
          "/contact",
          "/pricing",
        ],
        disallow: [
          "/admin",
          "/admin/*",
          "/api",
          "/api/*",
          "/checkout",
          "/cart",
          "/account",
          "/success",
          "/login",
          "/signup",
          "/unsubscribe",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
