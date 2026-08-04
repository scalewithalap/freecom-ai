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
  Film,
  ImageIcon,
  Music,
  CreditCard,
  MessageCircle,
  Lightbulb,
  type LucideIcon,
} from "lucide-react";
import { useUser, useClerk } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/store/cart-store";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchDrawer } from "@/components/search/SearchDrawer";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { HeaderTopBar } from "./HeaderTopBar";
import { siteConfig } from "@/lib/site-config";

// Icon mapping for dynamic AI tools from database
const ICON_MAP: Record<string, LucideIcon> = {
  search: Search,
  brain: Brain,
  "file-search": FileSearch,
  sparkles: Sparkles,
  "pen-tool": PenTool,
  "book-open": BookOpen,
  image: ImageIcon,
  film: Film,
  music: Music,
  "message-circle": MessageCircle,
  lightbulb: Lightbulb,
  "credit-card": CreditCard,
};

// Fallback AI tools sublinks if database is unavailable
const FALLBACK_AI_TOOLS = [
  {
    name: "Growth Engine",
    href: "/growth-engine",
    icon: Search,
    description: "Real-time SEO audit.",
  },
  {
    name: "Business Brain",
    href: "/brain",
    icon: Brain,
    description: "AI business advisor.",
  },
  {
    name: "Contract Analyzer",
    href: "/review",
    icon: FileSearch,
    description: "Review contracts.",
  },
  {
    name: "Idea Auditor",
    href: "/idea-auditor",
    icon: Sparkles,
    description: "Audit your startup ideas.",
  },
  {
    name: "Content Studio",
    href: "/studio",
    icon: PenTool,
    description: "Generate marketing content.",
  },
  {
    name: "Prompt Library",
    href: "/prompts",
    icon: BookOpen,
    description: "Curated AI prompts.",
  },
  {
    name: "Virtual Studio",
    href: "/virtual-studio",
    icon: ImageIcon,
    description: "AI image generation.",
  },
  {
    name: "Cinematic Creator",
    href: "/cinematic-creator",
    icon: Film,
    description: "AI video generation.",
  },
  {
    name: "Audio Lab",
    href: "/audio-lab",
    icon: Music,
    description: "AI music generation.",
  },
];

interface AIFeature {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  href: string | null;
  icon_key: string | null;
}

interface AIToolSubLink {
  name: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

interface NavLink {
  name: string;
  href: string;
  icon?: LucideIcon;
  isDropdown?: boolean;
  subLinks?: AIToolSubLink[];
}

// Static nav links (non-AI)
const staticNavLinks: NavLink[] = [
  { name: "Products", href: "/shop" },
  { name: "Bundles", href: "/bundles" },
  { name: "Pricing", href: "/pricing" },
  { name: "Blog", href: "/blog" },
];

// Admin email addresses - users with these emails see the Admin Panel link
const ADMIN_EMAILS = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",").map(
  (email) => email.trim().toLowerCase(),
);

function UserDropdown() {
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdmin = user?.emailAddresses?.some((email) =>
    ADMIN_EMAILS?.includes(email.emailAddress.toLowerCase()),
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
        className="relative w-9 h-9 rounded-full overflow-hidden border-2 border-us-primary hover:border-purple-600 transition-colors"
        aria-label="User menu"
        aria-haspopup="true"
        aria-expanded={open}
      >
        {userAvatar ? (
          <Image
            src={userAvatar}
            alt={userName}
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full bg-linear-to-br from-us-primary to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
            {userName.charAt(0).toUpperCase()}
          </div>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-fit bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
          {/* User Info */}
          <div className="flex items-center gap-2.5 px-4 py-3 border-b border-gray-100">
            <div className="relative w-10 h-10 rounded-full overflow-hidden border-2 border-us-primary hover:border-purple-600 transition-colors">
              {userAvatar ? (
                <Image
                  src={userAvatar}
                  alt={userName}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-linear-to-br from-us-primary to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
                  {userName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>
            <p className="flex flex-col">
              <span className="font-semibold text-us-headline truncate">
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
              className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-50 hover:text-us-primary transition-colors"
            >
              <Download className="w-4 h-4" />
              My Downloads
            </Link>

            <Link
              href="/billing"
              onClick={() => setOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-50 hover:text-us-primary transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              Billing & Plans
            </Link>

            <Link
              href="#"
              onClick={() => openUserProfile()}
              className="flex items-center gap-3 px-4 py-2.5 text-gray-700 hover:bg-gray-50 hover:text-us-primary transition-colors"
            >
              <Settings className="w-4 h-4" />
              Account Settings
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
              className="flex items-center gap-3 px-4 py-2.5 w-full text-left text-gray-700 hover:bg-red-50 hover:text-us-primary transition-colors"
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
  const { isSignedIn } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const { getItemCount, openCart } = useCartStore();
  const itemCount = getItemCount();
  const [showTopBar, setShowTopBar] = useState(true);
  const [aiTools, setAiTools] = useState<AIToolSubLink[]>(FALLBACK_AI_TOOLS);

  // Prevent hydration mismatch - only show cart count after client mount
  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch AI tools from Supabase
  useEffect(() => {
    const fetchAITools = async () => {
      try {
        const res = await fetch("/api/ai/features");
        if (res.ok) {
          const data = await res.json();
          if (data.features && data.features.length > 0) {
            // Filter out support_chat and map to sublink format
            const tools: AIToolSubLink[] = data.features
              .filter(
                (f: AIFeature) => f.feature_key !== "support_chat" && f.href,
              )
              .map((f: AIFeature) => ({
                name: f.name,
                href: f.href || "/ai-studio",
                icon: ICON_MAP[f.icon_key || "sparkles"] || Sparkles,
                description: f.description || "",
              }));
            if (tools.length > 0) {
              setAiTools(tools);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching AI tools:", error);
        // Keep using fallback
      }
    };
    fetchAITools();
  }, []);

  // Computed navLinks combining dynamic AI tools with static links
  const navLinks: NavLink[] = [
    {
      name: "AI Studio",
      href: "/ai-studio",
      icon: Sparkles,
      isDropdown: true,
      subLinks: aiTools,
    },
    ...staticNavLinks,
  ];

  // Robust sticky header - hide on scroll down, show on scroll up
  useEffect(() => {
    const threshold = 15;
    let lastScrollY = window.scrollY;
    let ticking = false;

    const updateHeader = () => {
      const currentScrollY = window.scrollY;

      // Logic for Top Bar visibility - only show at very top
      if (currentScrollY < 10) {
        setShowTopBar(true);
      } else {
        setShowTopBar(false);
      }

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
      <header
        className={`fixed top-0 left-0 z-50 w-screen transition-all duration-300 ease-in-out ${
          isVisible
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0"
        }`}
      >
        <div
          className={`transition-all duration-300 ease-in-out overflow-hidden ${showTopBar ? "max-h-12 opacity-100" : "max-h-0 opacity-0"}`}
        >
          <HeaderTopBar />
        </div>
        <nav className="bg-white/95 backdrop-blur-md shadow-sm border-b border-gray-100 w-full section-light-gradient">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
            <div className="flex items-center justify-between relative">
              {/* Logo */}
              <Link href="/" className="shrink-0 z-10 flex items-start gap-2">
                <Image
                  src="/next.svg"
                  alt={siteConfig.name}
                  width={120}
                  height={0}
                  className="h-5 sm:h-7 w-auto"
                  priority
                />
                {siteConfig.features.showBetaBadge && (
                  <span className="px-2 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-wide bg-linear-to-r from-us-primary to-purple-600 text-white rounded-full">
                    Beta
                  </span>
                )}
              </Link>

              {/* Desktop Navigation - Centered */}
              <div className="hidden md:flex items-center gap-8 absolute left-1/2 -translate-x-1/2">
                {navLinks.map((link) =>
                  link.isDropdown ? (
                    <div key={link.name} className="relative group z-50">
                      <Link
                        href={link.href}
                        className="flex items-center gap-1.5 text-purple-600 hover:text-us-primary font-bold text-lg transition-colors"
                      >
                        {link.icon && <link.icon className="w-5 h-5" />}
                        {link.name}
                        <ChevronDown className="w-4 h-4 group-hover:rotate-180 transition-transform" />
                      </Link>
                      {/* Dropdown Menu */}
                      <div className="absolute top-full left-full -translate-x-1/2 pt-3 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                        <div className="bg-white rounded-xl shadow-xl p-3 border border-gray-200 min-w-[600px] grid grid-cols-2 gap-2">
                          {link.subLinks?.map((subLink) => {
                            const Icon = subLink.icon;
                            return (
                              <Link
                                key={subLink.href}
                                href={subLink.href}
                                className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-purple-600/1 hover:bg-purple-600/5 transition-colors border border-gray-200"
                              >
                                <Icon className="w-5 h-5 text-purple-600 mr-1" />
                                <div>
                                  <p className="font-semibold text-gray-900 text-md">
                                    {subLink.name}
                                  </p>
                                  <p className="text-sm text-gray-600">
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
                      className="text-us-body hover:text-us-primary font-bold text-lg transition-colors"
                    >
                      {link.name}
                    </Link>
                  ),
                )}
              </div>
              {/* Right Side - Search, Cart, Auth, CTA */}
              <div className="flex items-center">
                {/* Desktop Search */}
                <button
                  onClick={() => setSearchOpen(true)}
                  className="hidden md:flex p-2 text-us-body hover:text-us-primary transition-colors"
                  aria-label="Search"
                >
                  <Search className="w-5 h-5" />
                </button>
                {/* Cart Button */}
                <button
                  onClick={openCart}
                  className="relative p-2 text-us-body hover:text-us-primary transition-colors"
                  aria-label="Open cart"
                >
                  <ShoppingCart className="w-5 h-5" />
                  {mounted && itemCount > 0 && (
                    <Badge className="absolute top-0 right-0 h-4 w-4 flex items-center justify-center font-semibold p-0 bg-us-primary text-white text-[11px] border-0">
                      {itemCount}
                    </Badge>
                  )}
                </button>

                {/* Custom User Dropdown */}
                <div className="ml-0.5 flex items-center gap-2">
                  {isSignedIn && (
                    <>
                      <NotificationBell />
                      <UserDropdown />
                    </>
                  )}
                </div>

                {!isSignedIn && (
                  <>
                    {/* Account/Login Link (Desktop) */}
                    <button
                      className="hidden md:flex p-2 text-us-body hover:text-us-primary transition-colors"
                      aria-label="Search"
                    >
                      <Link
                        href="/login"
                        className="hidden md:flex items-center gap-1 text-us-body hover:text-us-primary transition-colors"
                      >
                        <User className="w-5 h-5" />
                      </Link>
                    </button>

                    {/* GET PREMIUM CTA (Desktop only) */}
                    <Link href="/pricing" className="hidden md:block ml-1">
                      <Button className="from-us-primary hover:opacity-80 to-purple-600 bg-linear-to-r text-white font-bold rounded-full px-6 text-md transition-colors duration-300">
                        Get Premium
                      </Button>
                    </Link>
                  </>
                )}

                {/* Mobile Menu - Only render after mount to prevent hydration mismatch */}
                {mounted && (
                  <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                    <SheetTrigger asChild className="md:hidden">
                      <button
                        className="p-2 text-us-body"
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
                                      className="flex items-center gap-3 py-1.5 text-us-body hover:text-us-primary transition-colors"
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
                              className="text-xl font-medium text-us-body hover:text-us-primary transition-colors"
                            >
                              {link.name}
                            </Link>
                          ),
                        )}

                        <div className="border-t pt-6 mt-4 space-y-4">
                          {isSignedIn && (
                            <Link
                              href="/account"
                              onClick={() => setMobileMenuOpen(false)}
                              className="block text-xl font-medium text-us-body hover:text-us-primary transition-colors"
                            >
                              My Account
                            </Link>
                          )}

                          {!isSignedIn && (
                            <Link
                              href="/login"
                              onClick={() => setMobileMenuOpen(false)}
                              className="block text-xl font-medium text-us-body hover:text-us-primary transition-colors"
                            >
                              Sign In
                            </Link>
                          )}

                          <Link
                            href="/pricing"
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <Button className="w-full bg-us-primary hover:bg-purple-600 text-white font-semibold rounded-full transition-colors duration-300">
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
                    className="md:hidden p-2 text-us-body"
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
