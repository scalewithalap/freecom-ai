import type { Metadata } from "next";
import Script from "next/script";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { PaddleProvider } from "@/components/providers/paddle-provider";
import { GoogleFontsLoader } from "@/components/providers/GoogleFontsLoader";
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
import { siteConfig } from "@/lib/site-config";
import "./globals.css";

export const metadata: Metadata = {
  title: `${siteConfig.name} - ${siteConfig.tagline}`,
  description: siteConfig.description,
  keywords: siteConfig.seo.keywords.split(", "),
  authors: [{ name: siteConfig.name }],
  manifest: "/manifest.json",
  icons: {
    icon: "/Siteicon.png",
    shortcut: "/Siteicon.png",
    apple: "/Siteicon.png",
  },
  openGraph: {
    title: `${siteConfig.name} - ${siteConfig.tagline}`,
    description: siteConfig.description,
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
      <html lang="en">
        <head>
          {/* Dynamic Font Loading */}
          <GoogleFontsLoader />
          {/* PWA Meta Tags */}
          <meta name="theme-color" content="#CB0000" />
          <meta name="apple-mobile-web-app-capable" content="yes" />
          <meta
            name="apple-mobile-web-app-status-bar-style"
            content="default"
          />
          <meta name="apple-mobile-web-app-title" content={siteConfig.name} />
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
                fontFamily: "var(--font-body)",
              },
            }}
          />
        </body>
      </html>
    </ClerkProvider>
  );
}
