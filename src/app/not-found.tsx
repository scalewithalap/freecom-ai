import Link from "next/link";
import { Search, Home, ShoppingBag, HelpCircle } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4 pt-20 pb-20">
        <div className="max-w-lg w-full text-center">
          {/* 404 Visual */}
          <div className="mb-8">
            <div className="text-[150px] font-heading font-bold leading-none text-transparent bg-clip-text bg-linear-to-br from-zh-primary to-purple-600">
              404!
            </div>
          </div>

          {/* Message */}
          <h1 className="font-heading text-2xl md:text-3xl font-bold text-zh-headline mb-4">
            Page Not Found.
          </h1>
          <p className="text-gray-600 mb-8">
            Oops! The page you&apos;re looking for doesn&apos;t exist or has
            been moved. Let&apos;s get you back on track.
          </p>

          {/* Quick Links */}
          <div className="grid grid-cols-2 gap-4 mb-8">
            <Link href="/">
              <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 border-gray-200 hover:border-zh-primary hover:text-zh-primary transition-all"
              >
                <Home className="w-5 h-5" />
                <span className="font-semibold">Home</span>
              </Button>
            </Link>
            <Link href="/shop">
              <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 border-gray-200 hover:border-purple-600 hover:text-purple-600 transition-all"
              >
                <ShoppingBag className="w-5 h-5" />
                <span className="font-semibold">Shop</span>
              </Button>
            </Link>
            <Link href="/search">
              <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 border-gray-200 hover:border-zh-primary hover:text-zh-primary transition-all"
              >
                <Search className="w-5 h-5" />
                <span className="font-semibold">Search</span>
              </Button>
            </Link>
            <Link href="/contact">
              <Button
                variant="outline"
                className="w-full h-auto py-4 flex flex-col items-center gap-2 border-gray-200 hover:border-purple-600 hover:text-purple-600 transition-all"
              >
                <HelpCircle className="w-5 h-5" />
                <span className="font-semibold">Help</span>
              </Button>
            </Link>
          </div>

          {/* Primary CTA */}
          <Link href="/">
            <Button className="bg-zh-primary hover:bg-purple-600 text-white font-semibold px-8 py-3">
              Take Me Home
            </Button>
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
