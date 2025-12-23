import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// Define protected routes that require authentication
const isProtectedRoute = createRouteMatcher([
  "/account(.*)",
  "/checkout(.*)",
  "/admin(.*)",
  "/affiliate(.*)", // Add affiliate dashboard as protected
]);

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

    // Also trigger tracking via API (fire and forget)
    const trackingUrl = new URL("/api/affiliate/track", req.url);
    fetch(trackingUrl.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referral_code: refCode,
        landing_page: url.pathname,
        referrer_url: req.headers.get("referer"),
      }),
    }).catch(() => {
      // Ignore tracking errors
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
