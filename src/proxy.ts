import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Define protected routes that require authentication
// Note: /affiliate is NOT protected - page handles its own auth logic to allow guest viewing
const isProtectedRoute = createRouteMatcher([
  "/account(.*)",
  "/checkout(.*)",
  "/admin(.*)",
]);

/**
 * Track affiliate referral asynchronously
 * Uses a timeout to ensure the tracking doesn't block the response
 * but still has a chance to complete before serverless shutdown
 */
async function trackAffiliateReferral(
  trackingUrl: string,
  referralCode: string,
  landingPage: string,
  referrerUrl: string | null
): Promise<void> {
  try {
    const controller = new AbortController();
    // Set a timeout to abort if taking too long
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    await fetch(trackingUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referral_code: referralCode,
        landing_page: landingPage,
        referrer_url: referrerUrl,
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
  } catch (error) {
    // Log tracking failures for monitoring (don't throw)
    if (error instanceof Error && error.name !== "AbortError") {
      console.warn("Affiliate tracking failed:", error.message);
    }
    // Silently ignore AbortError (timeout) - tracking is best-effort
  }
}

export default clerkMiddleware(async (auth, req) => {
  const url = req.nextUrl.clone();

  // Handle affiliate referral tracking
  const refCode = url.searchParams.get("ref");
  if (refCode && refCode.trim()) {
    // Store referral info in cookie and redirect to clean URL
    const response = NextResponse.redirect(new URL(url.pathname, req.url));

    // Set referral cookie (30-day expiry)
    response.cookies.set("affiliate_ref", refCode.toUpperCase(), {
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: "/",
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    // Track the referral asynchronously with timeout
    // Note: In Edge runtime, this may not complete before function ends
    // The cookie is the source of truth; API tracking is supplementary for analytics
    const trackingUrl = new URL("/api/affiliate/track", req.url);
    trackAffiliateReferral(
      trackingUrl.toString(),
      refCode,
      url.pathname,
      req.headers.get("referer")
    ).catch((err) => {
      // Log in development for debugging, silent in production
      // Tracking is best-effort; cookie is source of truth
      if (process.env.NODE_ENV === "development" && err) {
        console.debug("Affiliate tracking background error:", err);
      }
    });

    return response;
  }

  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
