"use client";

import { motion } from "motion/react";
import { useUser } from "@clerk/nextjs";
import { Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { AccountNav } from "@/components/account/AccountNav";
import { SettingsTab } from "@/components/account/SettingsTab";
import { HeroOrbs } from "@/components/shared/PageAnimations";

export default function SettingsPage() {
  const { isLoaded } = useUser();

  if (!isLoaded) {
    return (
      <>
        <Header />
        <main className="pb-20 min-h-screen glass-page-section relative">
          <HeroOrbs />
          <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
            <div className="flex flex-col lg:flex-row gap-6">
              <div className="hidden lg:block w-64 shrink-0">
                <div className="glass-content-card p-4 h-96 animate-pulse" />
              </div>
              <div className="flex-1">
                <div className="glass-content-card p-12 flex items-center justify-center">
                  <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
                </div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="pb-20 min-h-screen glass-page-section relative">
        <HeroOrbs />
        <div className="relative z-10 max-w-[1440px] w-[95%] mx-auto py-8">
          {/* Page Header */}
          <motion.div
            className="mb-8"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <h1 className="font-heading text-3xl font-bold text-zh-headline">
              Settings
            </h1>
            <p className="text-gray-600 mt-1">
              Manage your preferences and account settings.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1">
              <SettingsTab />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
