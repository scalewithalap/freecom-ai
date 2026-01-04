"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  PenTool,
  Brain,
  FileSearch,
  BookOpen,
  Menu,
  X,
  ChevronLeft,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CreditMeter, TopupModal } from "@/components/credits";
import { CreditProvider, useCreditBalance } from "./CreditContext";

// AI Navigation items
const aiNavItems = [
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
    description: "Analyze contracts & pitches",
  },
  {
    name: "Prompt Library",
    href: "/prompts",
    icon: BookOpen,
    description: "Curated AI prompts",
  },
];

function AILayoutContent({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { balance, isLoading } = useCreditBalance();
  const [showTopup, setShowTopup] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-purple-50/30 to-blue-50/30">
      <Header />

      {/* AI Studio Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Back */}
            <div className="flex items-center gap-4">
              <Link
                href="/"
                className="flex items-center gap-2 text-gray-500 hover:text-gray-700"
              >
                <ChevronLeft className="w-5 h-5" />
                <span className="hidden sm:inline">Back to Store</span>
              </Link>
              <div className="h-6 w-px bg-gray-200" />
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold text-gray-900">AI Studio</span>
              </div>
            </div>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1">
              {aiNavItems.map((item) => {
                const isActive = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-purple-100 text-purple-700"
                        : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>

            {/* Credit Meter & Mobile Menu */}
            <div className="flex items-center gap-3">
              {!isLoading && balance && (
                <CreditMeter
                  totalAvailable={balance.totalAvailable}
                  subscriptionCredits={balance.subscriptionCredits}
                  subscriptionRemaining={balance.subscriptionRemaining}
                  topupCredits={balance.topupCredits}
                  currentTier={balance.currentTier}
                  variant="compact"
                  onTopupClick={() => setShowTopup(true)}
                />
              )}

              {/* Mobile menu button */}
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="md:hidden p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                {mobileMenuOpen ? (
                  <X className="w-5 h-5" />
                ) : (
                  <Menu className="w-5 h-5" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Navigation */}
          {mobileMenuOpen && (
            <nav className="md:hidden py-4 border-t border-gray-100">
              <div className="space-y-1">
                {aiNavItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-purple-100 text-purple-700"
                          : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                      }`}
                    >
                      <item.icon className="w-5 h-5" />
                      <div>
                        <p>{item.name}</p>
                        <p className="text-xs text-gray-500 font-normal">
                          {item.description}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </nav>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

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
