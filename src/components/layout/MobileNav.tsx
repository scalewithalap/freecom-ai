"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Home, ShoppingBag, ShoppingCart, User } from "lucide-react";
import { useCartStore } from "@/lib/store/cart-store";
import { useUser } from "@clerk/nextjs";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/shop", icon: ShoppingBag, label: "Shop" },
  { href: "/cart", icon: ShoppingCart, label: "Cart", showBadge: true },
  { href: "/account", icon: User, label: "Account" },
];

export function MobileNav() {
  const pathname = usePathname();
  const { getItemCount, openCart } = useCartStore();
  const { isSignedIn } = useUser();
  const itemCount = getItemCount();
  const [mounted, setMounted] = useState(false);

  // Prevent hydration mismatch - only show cart count after client mount
  useEffect(() => {
    setMounted(true);
  }, []);

  // Don't show on admin pages
  if (pathname.startsWith("/admin")) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white border-t border-gray-200 safe-area-inset-bottom">
      <div className="flex items-center justify-around h-16">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          // Handle cart specially - open drawer instead of navigating
          if (item.label === "Cart") {
            return (
              <button
                key={item.label}
                onClick={openCart}
                className={`flex flex-col items-center justify-center flex-1 h-full relative ${
                  isActive ? "text-us-primary" : "text-gray-500"
                }`}
              >
                <div className="relative">
                  <item.icon className="w-5 h-5" />
                  {mounted && itemCount > 0 && (
                    <span className="absolute -top-2 -right-2 w-4 h-4 bg-us-primary text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                      {itemCount > 9 ? "9+" : itemCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] mt-1 font-medium">
                  {item.label}
                </span>
              </button>
            );
          }

          // Account - redirect to login if not signed in
          if (item.label === "Account" && !isSignedIn) {
            return (
              <Link
                key={item.label}
                href="/login"
                className={`flex flex-col items-center justify-center flex-1 h-full ${
                  pathname === "/login" ? "text-us-primary" : "text-gray-500"
                }`}
              >
                <item.icon className="w-5 h-5" />
                <span className="text-[10px] mt-1 font-medium">Sign In</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center flex-1 h-full transition-colors ${
                isActive
                  ? "text-us-primary"
                  : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              {isActive && (
                <span className="absolute bottom-1 w-1 h-1 rounded-full bg-us-primary" />
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
