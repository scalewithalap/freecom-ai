import type { Metadata } from "next";
import Script from "next/script";
import { Manrope, Host_Grotesk } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { PaddleProvider } from "@/components/providers/paddle-provider";
import { NewsletterPopup } from "@/components/email/NewsletterPopup";
import { SalesTickerWidget } from "@/components/layout/SalesTickerWidget";
import { MobileNav } from "@/components/layout/MobileNav";
import { CookieConsent } from "@/components/CookieConsent";
import { LoadingBarWrapper } from "@/components/ui/LoadingBarWrapper";
import { ScrollToTop } from "@/components/ui/ScrollToTop";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { AIChatWidget } from "@/components/chat/AIChatWidget";
import {
  OrganizationSchema,
  WebSiteSchema,
} from "@/components/seo/StructuredData";
import {
  ServiceWorkerRegistration,
  PWAInstallPrompt,
  PushNotificationPrompt,
} from "@/components/pwa";
import { DateTimeProvider } from "@/hooks/useDateTime";
import { TopBarProvider } from "@/contexts/TopBarContext";
import "./globals.css";

// NOTE: For white-label customization, update these values
// via environment variables (see env.example for full list)
const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || "Digital Store";
const SITE_DESCRIPTION =
  process.env.NEXT_PUBLIC_SITE_DESCRIPTION ||
  "Digital products and resources for entrepreneurs who want to eliminate complexity and focus on what matters.";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const host_grotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-host-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${SITE_NAME} - Worry Less. Execute Smarter. Grow Faster.`,
  description: SITE_DESCRIPTION,
  keywords: [
    "digital products",
    "entrepreneur",
    "ebooks",
    "templates",
    "business",
    "productivity",
    "AI tools",
  ],
  authors: [{ name: SITE_NAME }],
  manifest: "/manifest.json",
  icons: {
    icon: "/Siteicon.png",
    shortcut: "/Siteicon.png",
    apple: "/Siteicon.png",
  },
  openGraph: {
    title: `${SITE_NAME} - Worry Less. Execute Smarter. Grow Faster.`,
    description: SITE_DESCRIPTION,
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClerkProvider>
      <html
        lang="en"
        className={`${manrope.variable} ${host_grotesk.variable}`}
      >
        <head>
          {/* PWA Meta Tags */}
          <meta name="theme-color" content="#CB0000" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta
            name="apple-mobile-web-app-status-bar-style"
            content="default"
          />
          <meta name="apple-mobile-web-app-title" content={SITE_NAME} />
          <link rel="apple-touch-icon" href="/icon-192x192.png" />
          {/* Paddle.js for payment processing */}
          <Script
            src="https://cdn.paddle.com/paddle/v2/paddle.js"
            strategy="beforeInteractive"
          />
        </head>
        <body className="antialiased min-h-screen pb-16 md:pb-0">
          {/* Global SEO Structured Data */}
          <OrganizationSchema />
          <WebSiteSchema />
          <LoadingBarWrapper />
          <DateTimeProvider>
            <TopBarProvider>
              <PaddleProvider>{children}</PaddleProvider>
            </TopBarProvider>
          </DateTimeProvider>
          <MobileNav />
          <NewsletterPopup delay={10000} />
          <SalesTickerWidget />
          <ScrollToTop />
          <ChatWidget />
          <AIChatWidget />
          <CookieConsent />
          {/* PWA Components */}
          <ServiceWorkerRegistration />
          <PWAInstallPrompt />
          <PushNotificationPrompt />
          <Toaster
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
              duration: 4000,
              style: {
                fontFamily: "var(--font-manrope)",
              },
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
