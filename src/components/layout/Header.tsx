"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Menu,
  X,
  ShoppingCart,
  User,
  Download,
  Settings,
  LogOut,
  Shield,
  Search,
  Sparkles,
  PenTool,
  Brain,
  FileSearch,
  BookOpen,
  ChevronDown,
  Boxes,
  Store,
  DollarSign,
} from "lucide-react";
import { SignedIn, SignedOut, useUser, useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/store/cart-store";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchDrawer } from "@/components/search/SearchDrawer";
import { NotificationBell } from "@/components/notifications/NotificationBell";

const navLinks = [
  {
    name: "AI Tools",
    href: "/studio",
    icon: Sparkles,
    isDropdown: true,
    subLinks: [
      {
        name: "Content Studio",
        href: "/studio",
        icon: PenTool,
        description: "Generate marketing content",
      },
      {
        name: "Business Brain",
        href: "/brain",
        icon: Brain,
        description: "AI business advisor",
      },
      {
        name: "Document Review",
        href: "/review",
        icon: FileSearch,
        description: "Analyze documents",
      },
      {
        name: "Prompt Library",
        href: "/prompts",
        icon: BookOpen,
        description: "Curated AI prompts",
      },
      {
        name: "Idea Auditor",
        href: "/idea-auditor",
        icon: Sparkles,
        description: "Audit your startup ideas",
      },
    ],
  },
  { name: "Products", href: "/shop", icon: Store },
  { name: "Bundles", href: "/bundles", icon: Boxes },
  { name: "Pricing", href: "/pricing", icon: DollarSign },
  { name: "Blog", href: "/blog", icon: BookOpen },
];

// Admin email addresses - users with these emails see the Admin Panel link
const ADMIN_EMAILS = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",").map(
  (email) => email.trim().toLowerCase()
);

function UserDropdown() {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.emailAddresses?.some((email) =>
    ADMIN_EMAILS?.includes(email.emailAddress.toLowerCase())
  );

  const userName = user?.firstName
    ? `${user.firstName} ${user.lastName || ""}`.trim()
    : "User";
  const userEmail = user?.emailAddresses?.[0]?.emailAddress || "";
  const userAvatar = user?.imageUrl;

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSignOut = () => {
    setOpen(false);
    signOut({ redirectUrl: "/" });
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setOpen(!open)}
        className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-[#CB0000] hover:border-purple-600 transition-colors"
      >
        {userAvatar ? (
          <Image
            src={userAvatar}
            alt={userName}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full bg-linear-to-br from-[#CB0000] to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
            {userName.charAt(0).toUpperCase()}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-fit bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
          {/* User Info */}
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-gray-100">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-[#CB0000] hover:border-purple-600 transition-colors">
              {userAvatar ? (
                <Image
                  src={userAvatar}
                  alt={userName}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-linear-to-br from-[#CB0000] to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
                  {userName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <p className="flex flex-col">
              <span className="font-semibold text-[#070707] truncate">
                {userName}
              </span>
              <span className="text-sm text-gray-500 truncate -mt-0.5">
                {userEmail}
              </span>
            </p>
          </div>

          {/* Menu Items */}
          <div className="py-2">
            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-50 hover:text-[#CB0000] transition-colors"
            >
              <Download className="w-4 h-4" />
              My Downloads
            </Link>

            <Link
              href="#"
              onClick={() => openUserProfile()}
              className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-50 hover:text-[#CB0000] transition-colors"
            >
              <Settings className="w-4 h-4" />
              My Account
            </Link>

            {isAdmin && (
              <Link
                href="/admin"
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-4 py-2.5 text-purple-600 hover:bg-purple-50 transition-colors"
              >
                <Shield className="w-4 h-4" />
                Admin Panel
              </Link>
            )}
          </div>

          {/* Sign Out */}
          <div className="border-t border-gray-100 pt-2">
            <button
              onClick={handleSignOut}
              className="flex items-center gap-3 px-4 py-2.5 w-full text-left text-gray-700 hover:bg-red-50 hover:text-[#CB0000] transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [topBarVisible, setTopBarVisible] = useState(true);
  const { getItemCount, openCart } = useCartStore();
  const itemCount = getItemCount();

  // Prevent hydration mismatch - only show cart count after client mount
  useEffect(() => {
    setMounted(true);
  }, []);

  // Robust sticky header - hide on scroll down, show on scroll up
  useEffect(() => {
    const threshold = 15;
    let lastScrollY = window.scrollY;
    let ticking = false;

    const updateHeader = () => {
      const currentScrollY = window.scrollY;

      // Don't hide if mobile menu is open
      if (mobileMenuOpen) {
        setIsVisible(true);
        lastScrollY = currentScrollY;
        ticking = false;
        return;
      }

      // Always show at top of page
      if (currentScrollY < 50) {
        setIsVisible(true);
        lastScrollY = currentScrollY;
        ticking = false;
        return;
      }

      const diff = Math.abs(currentScrollY - lastScrollY);

      // Only act if scrolled more than threshold
      if (diff > threshold) {
        if (currentScrollY > lastScrollY) {
          // Scrolling down
          setIsVisible(false);
        } else {
          // Scrolling up
          setIsVisible(true);
        }
        // Update lastScrollY only when we've exceeded threshold and acted
        lastScrollY = currentScrollY;
      }

      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateHeader);
        ticking = true;
      }
    };

    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileMenuOpen]);

  return (
    <>
      {/* Main Header Wrapper - Full Width Fixed */}
      <header
        className={`w-full fixed left-0 z-50 transition-all duration-300 ease-in-out ${
          isVisible
            ? "top-0 translate-y-0 opacity-100"
            : "-translate-y-full opacity-0"
        }`}
      >
        {/* Top Bar - Promotional Banner */}
        {topBarVisible && (
          <div className="w-full dark-gradient-background text-white py-3 text-center relative">
            <div className="text-gray-100 max-w-[1440px] w-[95%] mx-auto px-4 flex items-center justify-center gap-2 text-sm">
              <span className="font-medium ">
                🔥 Limited Time: Get{" "}
                <span className="text-[#F5A623] font-bold">30% OFF</span> all
                Premium Plans.
              </span>
              <Link
                href="/pricing"
                className="hidden -ml-1 sm:inline font-semibold text-white hover:text-[#F5A623] transition-colors underline underline-offset-2"
              >
                Claim Your Discount →
              </Link>
            </div>
            {/* Close Button */}
            <button
              onClick={() => setTopBarVisible(false)}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-white/70 hover:text-white transition-colors"
              aria-label="Close promotional banner"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Navigation Bar */}
        <nav className="w-full bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between relative">
              {/* Logo */}
              <Link href="/" className="shrink-0 z-10 flex items-center gap-2">
                <Image
                  src="/Logo.png"
                  alt="Zero Headache"
                  width={160}
                  height={40}
                  className="h-8 sm:h-10 w-auto"
                  priority
                />
                <span className="px-2 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-wide bg-linear-to-r from-[#CB0000] to-purple-600 text-white rounded-full">
                  Beta
                </span>
              </Link>

              {/* Desktop Navigation - Centered */}
              <div className="hidden md:flex items-center gap-6 absolute left-1/2 -translate-x-1/2">
                {navLinks.map((link) =>
                  link.isDropdown ? (
                    <div key={link.name} className="relative group">
                      <button className="flex items-center gap-1 text-[#1A1A1A] hover:text-[#CB0000] font-bold transition-colors">
                        <link.icon className="w-4 h-4" />
                        {link.name}
                        <ChevronDown className="w-3 h-3 ml-0.5 group-hover:rotate-180 transition-transform" />
                      </button>
                      {/* Dropdown Menu */}
                      <div className="absolute top-full left-full -translate-x-1/2 pt-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                        <div className="bg-white rounded-xl shadow-xl border border-gray-100 p-2 min-w-[220px]">
                          {link.subLinks?.map((subLink) => {
                            const Icon = subLink.icon;
                            return (
                              <Link
                                key={subLink.href}
                                href={subLink.href}
                                className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-purple-600/5 transition-colors border-t border-gray-100"
                              >
                                <Icon className="w-5 h-5 text-purple-600 mt-0.5" />
                                <div>
                                  <p className="font-semibold text-gray-900 text-sm">
                                    {subLink.name}
                                  </p>
                                  <p className="text-xs text-gray-600">
                                    {subLink.description}
                                  </p>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <Link
                      key={link.name}
                      href={link.href}
                      className="flex items-center gap-1.5 text-[#1A1A1A] hover:text-[#CB0000] font-bold transition-colors"
                    >
                      <link.icon className="w-4 h-4" />
                      {link.name}
                    </Link>
                  )
                )}
              </div>
              {/* Right Side - Search, Cart, Auth, CTA */}
              <div className="flex items-center gap-2">
                {/* Desktop Search */}
                <button
                  onClick={() => setSearchOpen(true)}
                  className="hidden md:flex p-2 text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                  aria-label="Search"
                >
                  <Search className="w-5 h-5" />
                </button>
                {/* Cart Button */}
                <button
                  onClick={openCart}
                  className="relative p-2 text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                  aria-label="Open cart"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {mounted && itemCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-[#CB0000] text-white text-xs border-0">
                      {itemCount}
                    </Badge>
                  )}
                </button>

                {/* Custom User Dropdown */}
                <SignedIn>
                  <NotificationBell />
                  <UserDropdown />
                </SignedIn>

                <SignedOut>
                  {/* Account/Login Link (Desktop) */}
                  <Link
                    href="/login"
                    className="hidden md:flex items-center gap-1 text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                  >
                    <User className="w-5 h-5" />
                  </Link>

                  {/* GET PREMIUM CTA (Desktop only) */}
                  <Link href="/pricing" className="hidden md:block">
                    <Button className="bg-[#CB0000] hover:bg-purple-600 text-white font-semibold rounded-full px-6 transition-colors duration-300">
                      GET PREMIUM
                    </Button>
                  </Link>
                </SignedOut>

                {/* Mobile Menu - Only render after mount to prevent hydration mismatch */}
                {mounted && (
                  <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                    <SheetTrigger asChild className="md:hidden">
                      <button
                        className="p-2 text-[#1A1A1A]"
                        aria-label="Toggle menu"
                      >
                        {mobileMenuOpen ? (
                          <X className="w-6 h-6" />
                        ) : (
                          <Menu className="w-6 h-6" />
                        )}
                      </button>
                    </SheetTrigger>
                    <SheetContent side="right" className="w-80 p-6">
                      <div className="flex flex-col gap-6 mt-8">
                        {navLinks.map((link) =>
                          link.isDropdown ? (
                            <div key={link.name} className="space-y-3">
                              <div className="flex items-center gap-2 text-xl font-medium text-purple-600">
                                <Sparkles className="w-5 h-5" />
                                {link.name}
                              </div>
                              <div className="pl-7 space-y-2">
                                {link.subLinks?.map((subLink) => {
                                  const Icon = subLink.icon;
                                  return (
                                    <Link
                                      key={subLink.href}
                                      href={subLink.href}
                                      onClick={() => setMobileMenuOpen(false)}
                                      className="flex items-center gap-3 py-1.5 text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                                    >
                                      <Icon className="w-4 h-4 text-purple-500" />
                                      <span className="font-medium">
                                        {subLink.name}
                                      </span>
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            <Link
                              key={link.name}
                              href={link.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className="text-xl font-medium text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                            >
                              {link.name}
                            </Link>
                          )
                        )}

                        <div className="border-t pt-6 mt-4 space-y-4">
                          <SignedIn>
                            <Link
                              href="/account"
                              onClick={() => setMobileMenuOpen(false)}
                              className="block text-xl font-medium text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                            >
                              My Account
                            </Link>
                          </SignedIn>

                          <SignedOut>
                            <Link
                              href="/login"
                              onClick={() => setMobileMenuOpen(false)}
                              className="block text-xl font-medium text-[#1A1A1A] hover:text-[#CB0000] transition-colors"
                            >
                              Sign In
                            </Link>
                          </SignedOut>

                          <Link
                            href="/pricing"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <Button className="w-full bg-[#CB0000] hover:bg-purple-600 text-white font-semibold rounded-full transition-colors duration-300">
                              GET PREMIUM
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </SheetContent>
                  </Sheet>
                )}
                {/* Fallback mobile menu button before mount */}
                {!mounted && (
                  <button
                    className="md:hidden p-2 text-[#1A1A1A]"
                    aria-label="Toggle Menu"
                  >
                    <Menu className="w-6 h-6" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </nav>
      </header>

      {/* Cart Drawer */}
      <CartDrawer />

      {/* Search Drawer */}
      <SearchDrawer isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
