"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  PenTool,
  Brain,
  FileSearch,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Film,
  Search,
  Music,
  Lightbulb,
  ShoppingCart,
  User,
  LogOut,
  Settings,
  Shield,
  Download,
  Menu,
  X,
  CreditCard,
  Zap,
  ArrowLeft,
  Store,
} from "lucide-react";
import { SignedIn, SignedOut, useUser, useClerk } from "@clerk/nextjs";
import { Footer } from "@/components/layout/Footer";
import { CreditMeter, TopupModal } from "@/components/credits";
import { CreditProvider, useCreditBalance } from "./CreditContext";
import { PremiumTooltip } from "@/components/ui/tooltip";
import { useCartStore } from "@/lib/store/cart-store";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { SearchDrawer } from "@/components/search/SearchDrawer";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/lib/site-config";

import { type LucideIcon } from "lucide-react";

// Admin emails
const ADMIN_EMAILS = process.env.NEXT_PUBLIC_ADMIN_EMAILS?.split(",").map(
  (email) => email.trim().toLowerCase()
);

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
  lightbulb: Lightbulb,
  "credit-card": CreditCard,
};

interface AIFeature {
  id: string;
  feature_key: string;
  name: string;
  description: string | null;
  href: string | null;
  icon_key: string | null;
  display_order: number;
}

interface AINavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  description: string;
}

// Fallback AI Navigation items
const FALLBACK_AI_TOOLS: AINavItem[] = [
  {
    name: "Growth Engine",
    href: "/growth-engine",
    icon: Search,
    description: "Real-time SEO audit",
  },
  {
    name: "Business Brain",
    href: "/brain",
    icon: Brain,
    description: "AI business advisor",
  },
  {
    name: "Contract Analyzer",
    href: "/review",
    icon: FileSearch,
    description: "Review contracts",
  },
  {
    name: "Idea Auditor",
    href: "/idea-auditor",
    icon: Lightbulb,
    description: "Audit startup ideas",
  },
  {
    name: "Content Studio",
    href: "/studio",
    icon: PenTool,
    description: "Marketing content",
  },
  {
    name: "Prompt Library",
    href: "/prompts",
    icon: BookOpen,
    description: "Curated AI prompts",
  },
  {
    name: "Virtual Studio",
    href: "/virtual-studio",
    icon: ImageIcon,
    description: "AI image generation",
  },
  {
    name: "Cinematic Creator",
    href: "/cinematic-creator",
    icon: Film,
    description: "AI video generation",
  },
  {
    name: "Audio Lab",
    href: "/audio-lab",
    icon: Music,
    description: "AI music generation",
  },
];

// User Dropdown Component
function UserDropdown({ isCollapsed }: { isCollapsed: boolean }) {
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

  const userButton = (
    <button
      onClick={() => setOpen(!open)}
      className={`flex items-center gap-3 p-2 rounded-xl hover:bg-white/50 transition-all duration-200 border border-transparent hover:border-purple-100 group ${
        isCollapsed ? "justify-center" : "w-full"
      }`}
    >
      <div className="relative shrink-0">
        {userAvatar ? (
          <Image
            src={userAvatar}
            alt={userName}
            width={36}
            height={36}
            className="w-9 h-9 rounded-full border-2 border-us-primary object-cover ring-2 ring-white shadow-sm"
          />
        ) : (
          <div className="w-9 h-9 bg-linear-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
            <User className="w-4 h-4 text-purple-600" />
          </div>
        )}
        <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
      </div>

      {!isCollapsed && (
        <div className="text-left flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate group-hover:text-purple-600 transition-colors">
            {userName}
          </p>
          <p className="text-xs text-gray-500 truncate">Free Plan</p>
        </div>
      )}

      {!isCollapsed && (
        <Settings className="w-4 h-4 text-gray-400 group-hover:text-purple-500 transition-colors" />
      )}
    </button>
  );

  return (
    <div className="relative" ref={dropdownRef}>
      {isCollapsed ? (
        <PremiumTooltip description={userName} side="right" size="lg">
          {userButton}
        </PremiumTooltip>
      ) : (
        userButton
      )}

      {/* Dropdown Menu */}
      {open && (
        <div
          className={`absolute ${isCollapsed ? "left-full ml-4" : "bottom-full mb-3 left-2"} w-80 bg-white backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 ring-1 ring-black/5 py-1.5 z-50 transform origin-bottom-left transition-all duration-200 animate-in fade-in zoom-in-95 slide-in-from-bottom-2`}
        >
          <div className="flex items-center px-4 py-2 border-b border-gray-100">
            <div className="relative shrink-0">
              {userAvatar ? (
                <Image
                  src={userAvatar}
                  alt={userName}
                  width={50}
                  height={50}
                  className="w-10 h-10 rounded-full border-2 border-us-primary object-cover ring-2 ring-white shadow-sm"
                />
              ) : (
                <div className="w-10 h-10 bg-linear-to-br from-purple-100 to-blue-100 rounded-full flex items-center justify-center ring-2 ring-white shadow-sm">
                  <User className="w-5 h-5 text-purple-600" />
                </div>
              )}
              <div className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full"></div>
            </div>

            <div className="pr-4 pl-3 bg-gray-50/50 rounded-t-2xl">
              <p className="font-heading text-base font-semibold text-gray-900">
                {userName}
              </p>
              <p className="text-sm text-gray-600 truncate">{userEmail}</p>
            </div>
          </div>
          <div className="p-1.5 space-y-0.5">
            <Link
              href="/billing"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-colors"
            >
              <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-purple-100 group-hover:text-purple-600 transition-colors">
                <CreditCard className="w-4 h-4" />
              </div>
              <span>Billing & Plans</span>
            </Link>

            <button
              onClick={() => {
                setOpen(false);
                openUserProfile();
              }}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-colors"
            >
              <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-purple-100 group-hover:text-purple-600 transition-colors">
                <Settings className="w-4 h-4" />
              </div>
              <span>Account Settings</span>
            </button>

            <Link
              href="/account"
              onClick={() => setOpen(false)}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-colors"
            >
              <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-purple-100 group-hover:text-purple-600 transition-colors">
                <Download className="w-4 h-4" />
              </div>
              <span>My Downloads</span>
            </Link>

            <Link
              href="/shop"
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-gray-700 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-colors"
            >
              <div className="p-1.5 bg-gray-100 rounded-lg group-hover:bg-purple-100 group-hover:text-purple-600 transition-colors">
                <Store className="w-4 h-4" />
              </div>
              <span>Back to Store</span>
            </Link>
          </div>

          {isAdmin && (
            <>
              <div className="h-px bg-gray-100 my-1 mx-4" />
              <div className="p-1.5">
                <Link
                  href="/admin"
                  onClick={() => setOpen(false)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-amber-700 hover:bg-amber-50 rounded-xl transition-colors"
                >
                  <div className="p-1.5 bg-amber-100 text-amber-600 rounded-lg">
                    <Shield className="w-4 h-4" />
                  </div>
                  <span>Admin Panel</span>
                </Link>
              </div>
            </>
          )}
          <div className="p-1.5">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-red-600 hover:bg-red-50 rounded-xl transition-colors"
            >
              <div className="p-1.5 bg-red-100 text-red-500 rounded-lg">
                <LogOut className="w-4 h-4" />
              </div>
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function AILayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { balance, isLoading } = useCreditBalance();
  const [showTopup, setShowTopup] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("ai_sidebar_collapsed");
      return saved === "true";
    }
    return false;
  });

  const { items, openCart } = useCartStore();
  const cartItemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  // Dynamic AI tools from Supabase
  const [aiNavItems, setAiNavItems] = useState<AINavItem[]>(FALLBACK_AI_TOOLS);

  // Fetch AI tools from API
  useEffect(() => {
    const fetchAITools = async () => {
      try {
        const res = await fetch("/api/ai/features");
        if (res.ok) {
          const data = await res.json();
          if (data.features && data.features.length > 0) {
            // Filter out support_chat and map to nav item format
            const tools: AINavItem[] = data.features
              .filter(
                (f: AIFeature) => f.feature_key !== "support_chat" && f.href
              )
              .map((f: AIFeature) => ({
                name: f.name,
                href: f.href || "/ai-tools",
                icon: ICON_MAP[f.icon_key || "sparkles"] || Sparkles,
                description: f.description || "",
              }));
            if (tools.length > 0) {
              setAiNavItems(tools);
            }
          }
        }
      } catch (error) {
        console.error("Error fetching AI tools for sidebar:", error);
        // Keep using fallback
      }
    };
    fetchAITools();
  }, []);

  // Persist collapsed state
  useEffect(() => {
    localStorage.setItem("ai_sidebar_collapsed", String(isCollapsed));
  }, [isCollapsed]);

  return (
    <div className="min-h-screen bg-[#F3F4F6] flex flex-col">
      {/* Main Layout with Sidebar */}
      <div className="flex flex-1 relative">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden md:flex flex-col sticky top-0 h-screen bg-white/80 backdrop-blur-xl border-r border-white/20 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.1)] z-40 transition-all duration-300 ${
            isCollapsed ? "w-[90px]" : "w-[300px]"
          }`}
        >
          {/* Background Gradient for Sidebar */}
          <div className="absolute inset-0 bg-linear-to-b from-[#F3F4F6] via-white/50 to-white/20 pointer-events-none" />

          {/* Logo & Brand */}
          <div
            className={`relative pt-6 pb-4 ${isCollapsed ? "px-0 flex flex-col items-center" : "px-5"}`}
          >
            <div
              className={`flex items-center ${isCollapsed ? "justify-center w-full" : "justify-start"}`}
            >
              {!isCollapsed ? (
                <Link href="/" className="flex items-center gap-2.5">
                  <Image
                    src="/logo.png"
                    alt={siteConfig.name}
                    width={200}
                    height={0}
                    className="h-8 sm:h-10 w-auto object-contain"
                  />
                  <Badge className="px-2 py-0.5 text-[10px] sm:text-xs font-bold uppercase tracking-wide bg-linear-to-r from-us-primary to-purple-600 text-white rounded-full">
                    BETA
                  </Badge>
                </Link>
              ) : (
                <Link
                  href="/"
                  className="flex items-center justify-center hover:scale-110 transition-transform duration-300"
                >
                  <Image
                    src="/icon-512x512.png"
                    alt={siteConfig.name}
                    width={40}
                    height={40}
                    className="w-10 h-10 object-contain rounded-xl"
                  />
                </Link>
              )}
            </div>
          </div>

          {/* Navigation Items */}
          <div
            className={`flex-1 overflow-y-auto py-2 space-y-8 scrollbar-hide relative ${isCollapsed ? "px-0" : "px-4"}`}
          >
            <nav
              className={`space-y-1.5 ${isCollapsed ? "flex flex-col items-center" : ""}`}
            >
              {!isCollapsed && (
                <p className="pb-1.5 pt-2 pl-0 text-sm font-bold flex items-center gap-2 text-gray-500 uppercase tracking-widest mb-3 ml-1">
                  <Sparkles className="w-4 h-4" /> AI Studio
                </p>
              )}
              {aiNavItems.map((item) => {
                const isActive = pathname.startsWith(item.href);

                const linkContent = (
                  <>
                    <item.icon
                      className={`w-5 h-5 shrink-0 transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-gray-700 group-hover:text-us-primary"
                      }`}
                    />
                    {!isCollapsed && (
                      <span className="truncate">{item.name}</span>
                    )}
                    {isActive && !isCollapsed && (
                      <ChevronRight className="w-4 h-4 ml-auto" />
                    )}
                  </>
                );

                // Collapsed: Show title + description in tooltip
                // Expanded: Show only description in tooltip on hover
                return isCollapsed ? (
                  <PremiumTooltip
                    key={item.href}
                    title={item.name}
                    description={item.description}
                    side="right"
                    size="md"
                  >
                    <Link
                      href={item.href}
                      className={`group relative flex items-center justify-center w-10 h-10 rounded-full text-md font-semibold transition-all duration-200 ${
                        isActive
                          ? "bg-linear-to-r to-purple-600 from-us-primary text-white shadow-lg shadow-purple-600/25"
                          : "text-gray-700 hover:bg-gray-50 hover:text-us-primary"
                      }`}
                    >
                      {linkContent}
                    </Link>
                  </PremiumTooltip>
                ) : (
                  <PremiumTooltip
                    key={item.href}
                    description={item.description}
                    side="right"
                    size="md"
                  >
                    <Link
                      href={item.href}
                      className={`group relative flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-md font-semibold transition-all duration-200 ${
                        isActive
                          ? "bg-linear-to-r to-purple-600 from-us-primary text-white shadow-lg shadow-purple-600/25"
                          : "text-gray-700 hover:bg-gray-50 hover:text-us-primary hover:border border-gray-200"
                      }`}
                    >
                      {linkContent}
                    </Link>
                  </PremiumTooltip>
                );
              })}
            </nav>
          </div>

          {/* Bottom Section */}
          <div
            className={`relative py-4 bg-white/50 border-t border-gray-100 backdrop-blur-md ${isCollapsed ? "px-0 flex flex-col items-center" : "px-4"}`}
          >
            <div
              className={`space-y-3 ${isCollapsed ? "w-full flex flex-col items-center" : "w-full"}`}
            >
              {/* Credits & Quick Actions Row */}
              <div
                className={
                  !isCollapsed
                    ? "flex items-center justify-center gap-2"
                    : "space-y-4 w-full flex flex-col items-center"
                }
              >
                {/* Quick Actions Bar */}
                <div
                  className={`${
                    isCollapsed
                      ? "flex flex-col gap-3 items-center w-full"
                      : "flex items-center gap-2"
                  }`}
                >
                  <PremiumTooltip
                    description="Search"
                    side={isCollapsed ? "right" : "bottom"}
                  >
                    <button
                      onClick={() => setSearchOpen(true)}
                      className="w-10 h-10 flex items-center justify-center rounded-full text-gray-700 bg-white border border-gray-200 hover:text-purple-600 hover:border-purple-200 hover:shadow-md transition-all disabled:opacity-50"
                    >
                      <Search className="w-5 h-5" />
                    </button>
                  </PremiumTooltip>

                  <PremiumTooltip
                    description="Cart"
                    side={isCollapsed ? "right" : "top"}
                  >
                    <button
                      onClick={openCart}
                      className="relative w-10 h-10 flex items-center justify-center rounded-full text-gray-700 bg-white border border-gray-200 hover:text-purple-600 hover:border-purple-200 hover:shadow-md transition-all"
                    >
                      <ShoppingCart className="w-5 h-5" />
                      {cartItemCount > 0 && (
                        <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center font-semibold justify-center text-[11px] bg-us-primary border border-white">
                          {cartItemCount}
                        </Badge>
                      )}
                    </button>
                  </PremiumTooltip>

                  <PremiumTooltip
                    description="Notifications"
                    side={isCollapsed ? "right" : "bottom"}
                  >
                    <div className="relative w-10 h-10 flex items-center justify-center rounded-full text-gray-700 bg-white border border-gray-200 hover:text-purple-600 hover:border-purple-200 hover:shadow-md transition-all cursor-pointer">
                      <NotificationBell
                        position="top-left"
                        badgePosition="sidebar"
                      />
                    </div>
                  </PremiumTooltip>
                </div>
                {/* Credit Meter */}
                {!isLoading && balance && (
                  <div
                    className={
                      isCollapsed ? "flex justify-center w-full" : "shrink-0"
                    }
                  >
                    {isCollapsed ? (
                      <PremiumTooltip
                        description={`Available Credits: ${balance.totalAvailable}`}
                        side="right"
                      >
                        <button
                          onClick={() => setShowTopup(true)}
                          className="w-10 h-10 rounded-full bg-linear-to-br from-us-primary to-purple-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/20 hover:scale-105 transition-transform"
                        >
                          <Zap className="w-4 h-4 fill-current" />
                        </button>
                      </PremiumTooltip>
                    ) : (
                      <CreditMeter
                        totalAvailable={balance.totalAvailable}
                        subscriptionCredits={balance.subscriptionCredits}
                        subscriptionRemaining={balance.subscriptionRemaining}
                        topupCredits={balance.topupCredits}
                        currentTier={balance.currentTier}
                        variant="compact"
                        showTopupButton={false}
                        onTopupClick={() => setShowTopup(true)}
                      />
                    )}
                  </div>
                )}
              </div>

              {/* User Section */}
              <SignedIn>
                <UserDropdown isCollapsed={isCollapsed} />
              </SignedIn>

              <SignedOut>
                {isCollapsed ? (
                  <PremiumTooltip description="Sign In" side="right" size="lg">
                    <Link
                      href="/sign-in"
                      className="flex items-center justify-center w-10 h-10 bg-us-headline text-white rounded-xl hover:bg-gray-800 transition-colors shadow-lg shadow-black/20"
                    >
                      <User className="w-5 h-5" />
                    </Link>
                  </PremiumTooltip>
                ) : (
                  <Link href="/sign-in" className="block">
                    <Button className="w-full bg-us-headline hover:bg-gray-800 text-white font-medium h-11 rounded-xl shadow-lg shadow-black/10 hover:shadow-xl transition-all hover:-translate-y-0.5">
                      Sign In
                    </Button>
                  </Link>
                )}
              </SignedOut>
            </div>
          </div>

          {/* Collapsible Toggle */}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute -right-4 top-7.5 w-8 h-8 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-md text-gray-400 hover:text-purple-600 hover:border-purple-200 transition-all z-50 group hover:scale-110"
          >
            {isCollapsed ? (
              <ChevronRight className="w-5 h-5 ml-0.5" />
            ) : (
              <ChevronLeft className="w-5 h-5" />
            )}
          </button>
        </aside>

        {/* Content Side */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile Header */}
          <div className="md:hidden flex-none bg-white border-b border-gray-100 z-40 sticky top-0">
            <div className="flex items-center justify-between px-4 py-3">
              <Link href="/" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-linear-to-br from-us-headline to-[#333] rounded-lg flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-gray-900">AI Studio</span>
              </Link>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setSearchOpen(true)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <Search className="w-5 h-5 text-gray-600" />
                </button>

                <button
                  onClick={openCart}
                  className="relative p-2 hover:bg-gray-100 rounded-lg"
                >
                  <ShoppingCart className="w-5 h-5 text-gray-600" />
                  {cartItemCount > 0 && (
                    <Badge className="absolute -top-1 -right-1 h-4 w-4 p-0 flex items-center justify-center text-xs bg-red-500">
                      {cartItemCount}
                    </Badge>
                  )}
                </button>

                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  {mobileMenuOpen ? (
                    <X className="w-5 h-5 text-gray-600" />
                  ) : (
                    <Menu className="w-5 h-5 text-gray-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Mobile Menu */}
            {mobileMenuOpen && (
              <div className="absolute top-full left-0 right-0 bg-white border-b border-gray-200 shadow-xl max-h-[80vh] overflow-y-auto animate-in slide-in-from-top-2">
                <nav className="p-4 space-y-1">
                  {aiNavItems.map((item) => {
                    const isActive = pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                          isActive
                            ? "bg-purple-50 text-purple-600 border border-purple-100"
                            : "text-gray-600 hover:bg-gray-50"
                        }`}
                      >
                        <item.icon
                          className={`w-5 h-5 ${isActive ? "text-purple-600" : "text-gray-400"}`}
                        />
                        <div>
                          <p>{item.name}</p>
                          <p className="text-xs text-gray-500 font-normal">
                            {item.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}

                  <div className="border-t border-gray-100 pt-3 mt-3">
                    <Link
                      href="/"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-gray-50 rounded-xl"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      <span>Back to Store</span>
                    </Link>
                  </div>

                  {/* Mobile User Section */}
                  <div className="border-t border-gray-100 pt-3 mt-3">
                    <SignedIn>
                      <UserDropdown isCollapsed={false} />
                    </SignedIn>
                    <SignedOut>
                      <Link
                        href="/sign-in"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        <Button className="w-full bg-us-headline hover:bg-gray-800 text-white h-11 rounded-xl">
                          Sign In
                        </Button>
                      </Link>
                    </SignedOut>
                  </div>
                </nav>
              </div>
            )}
          </div>

          {/* Main Content (Scrollable) */}
          <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-8 animate-in fade-in duration-500">
            {children}
          </main>
        </div>
      </div>

      {/* Footer - Full Width, below flex container */}
      <Footer />

      {/* Top-up Modal */}
      <TopupModal
        isOpen={showTopup}
        onClose={() => setShowTopup(false)}
        currentCredits={balance?.totalAvailable || 0}
      />

      {/* Search Drawer */}
      <SearchDrawer isOpen={searchOpen} onClose={() => setSearchOpen(false)} />

      {/* Cart Drawer */}
      <CartDrawer />
    </div>
  );
}

export default function AILayout({ children }: { children: React.ReactNode }) {
  return (
    <CreditProvider>
      <AILayoutContent>{children}</AILayoutContent>
    </CreditProvider>
  );
}
