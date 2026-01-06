"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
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
  Home,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CreditMeter, TopupModal } from "@/components/credits";
import { CreditProvider, useCreditBalance } from "./CreditContext";
import { PremiumTooltip } from "@/components/ui/tooltip";

// AI Navigation items - ordered to match header dropdown
const aiNavItems = [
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

function AILayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { balance, isLoading } = useCreditBalance();
  const [showTopup, setShowTopup] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("ai_sidebar_collapsed");
      return saved === "true";
    }
    return false;
  });

  // Persist collapsed state
  useEffect(() => {
    localStorage.setItem("ai_sidebar_collapsed", String(isCollapsed));
  }, [isCollapsed]);

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-50 via-purple-50/30 to-blue-50/30">
      <Header />

      <div className="flex relative">
        {/* Collapsible Sidebar */}
        <aside
          className={`hidden md:flex flex-col sticky top-[72px] h-[calc(100vh-72px)] bg-white border-r border-gray-100 z-30 transition-all duration-300 shrink-0 ${
            isCollapsed ? "w-[72px]" : "w-[240px]"
          }`}
        >
          {/* Sidebar Header */}
          <div className={`p-4 ${isCollapsed ? "px-3" : ""}`}>
            <div className="flex items-center justify-between">
              {!isCollapsed && (
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-linear-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <Sparkles className="w-4 h-4 text-white" />
                  </div>
                  <span className="font-bold text-gray-900">AI Studio</span>
                </div>
              )}
              <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className={`p-2 hover:bg-gray-100 rounded-lg transition-colors ${isCollapsed ? "mx-auto" : ""}`}
                title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                {isCollapsed ? (
                  <ChevronRight className="w-4 h-4 text-gray-600" />
                ) : (
                  <ChevronLeft className="w-4 h-4 text-gray-600" />
                )}
              </button>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 px-3 py-2 space-y-1 overflow-y-auto">
            {aiNavItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              const NavLink = (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? "bg-purple-100 text-purple-700"
                      : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                  } ${isCollapsed ? "justify-center px-2" : ""}`}
                >
                  <item.icon
                    className={`w-5 h-5 shrink-0 ${isActive ? "text-purple-600" : ""}`}
                  />
                  {!isCollapsed && (
                    <span className="truncate">{item.name}</span>
                  )}
                </Link>
              );

              return isCollapsed ? (
                <PremiumTooltip
                  key={item.href}
                  description={item.name}
                  side="right"
                  size="lg"
                  asChild={false}
                >
                  {NavLink}
                </PremiumTooltip>
              ) : (
                NavLink
              );
            })}
          </nav>

          {/* Bottom Section */}
          <div
            className={`p-4 border-t border-gray-100 ${isCollapsed ? "px-3" : ""}`}
          >
            {/* Back to Store */}
            {isCollapsed ? (
              <PremiumTooltip
                description="Back to Store"
                side="right"
                size="lg"
              >
                <Link
                  href="/"
                  className="flex items-center justify-center p-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors"
                >
                  <Home className="w-5 h-5" />
                </Link>
              </PremiumTooltip>
            ) : (
              <Link
                href="/"
                className="flex items-center gap-2 px-3 py-2.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-xl transition-colors text-sm font-medium"
              >
                <Home className="w-5 h-5" />
                <span>Back to Store</span>
              </Link>
            )}

            {/* Credit Meter */}
            {!isLoading && balance && (
              <div className={`mt-3 ${isCollapsed ? "px-1" : ""}`}>
                <CreditMeter
                  totalAvailable={balance.totalAvailable}
                  subscriptionCredits={balance.subscriptionCredits}
                  subscriptionRemaining={balance.subscriptionRemaining}
                  topupCredits={balance.topupCredits}
                  currentTier={balance.currentTier}
                  variant="compact"
                  showTopupButton={!isCollapsed}
                  onTopupClick={() => setShowTopup(true)}
                />
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Header Bar */}
        <div className="md:hidden fixed top-[72px] left-0 right-0 bg-white border-b border-gray-100 z-30 overflow-x-auto">
          <div className="flex items-center gap-1 px-4 py-2">
            {aiNavItems.map((item) => {
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-purple-100 text-purple-700"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Main Content */}
        <main className="flex-1 min-h-[calc(100vh-72px)] transition-all duration-300 mt-12 md:mt-0">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {children}
          </div>
        </main>
      </div>

      <Footer />

      {/* Top-up Modal */}
      <TopupModal
        isOpen={showTopup}
        onClose={() => setShowTopup(false)}
        currentCredits={balance?.totalAvailable || 0}
      />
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
