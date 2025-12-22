import type { Metadata } from "next";
import Script from "next/script";
import { Manrope, Space_Grotesk } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import { PaddleProvider } from "@/components/providers/paddle-provider";
import { NewsletterPopup } from "@/components/email/NewsletterPopup";
import { SalesTickerWidget } from "@/components/layout/SalesTickerWidget";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-space-grotesk",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Zero Headache - Worry Less. Execute Smarter. Grow Faster.",
  description:
    "Digital products and resources for entrepreneurs who want to eliminate complexity and focus on what matters. Ebooks, templates, and systems for business growth.",
  keywords: [
    "digital products",
    "entrepreneur",
    "ebooks",
    "templates",
    "business",
    "productivity",
    "AI tools",
  ],
  authors: [{ name: "Zero Headache" }],
  openGraph: {
    title: "Zero Headache - Worry Less. Execute Smarter. Grow Faster.",
    description:
      "Digital products and resources for entrepreneurs who want to eliminate complexity.",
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
        className={`${manrope.variable} ${spaceGrotesk.variable}`}
      >
        <head>
          {/* Paddle.js for payment processing */}
          <Script
            src="https://cdn.paddle.com/paddle/v2/paddle.js"
            strategy="beforeInteractive"
          />
        </head>
        <body className="antialiased min-h-screen">
          <PaddleProvider>{children}</PaddleProvider>
          <NewsletterPopup delay={10000} />
          <SalesTickerWidget />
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
