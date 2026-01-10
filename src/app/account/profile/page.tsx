"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { useUser, useClerk } from "@clerk/nextjs";
import {
  User,
  Mail,
  Calendar,
  Package,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { AccountNav } from "@/components/account/AccountNav";
import { HeroOrbs } from "@/components/shared/PageAnimations";

interface Purchase {
  id: string;
  productId: string;
  productName: string;
  price: number;
}

export default function ProfilePage() {
  const { user, isLoaded } = useUser();
  const { openUserProfile } = useClerk();
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchPurchases() {
      if (!isLoaded || !user) return;

      try {
        const response = await fetch("/api/purchases");
        if (response.ok) {
          const data = await response.json();
          setPurchases(data.purchases || []);
        }
      } catch (error) {
        console.error("Error fetching purchases:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchPurchases();
  }, [isLoaded, user]);

  if (!isLoaded || loading) {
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
              Profile
            </h1>
            <p className="text-gray-600 mt-1">
              View and manage your personal information.
            </p>
          </motion.div>

          <div className="flex flex-col lg:flex-row gap-6">
            <AccountNav />

            <div className="flex-1 space-y-6">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-content-card p-6"
              >
                <h2 className="font-heading font-bold text-xl text-zh-headline mb-6">
                  Profile Information
                </h2>

                <div className="space-y-6">
                  {/* Avatar and Name */}
                  <div className="flex items-center gap-4 p-4 glass-feature-card">
                    <div className="relative w-20 h-20 bg-linear-to-br from-zh-primary to-purple-600 rounded-full flex items-center justify-center overflow-hidden shrink-0">
                      {user?.imageUrl ? (
                        <Image
                          src={user.imageUrl}
                          alt={user.firstName || "User"}
                          width={80}
                          height={80}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        <span className="text-white font-heading font-bold text-2xl">
                          {(
                            user?.firstName ||
                            user?.emailAddresses[0]?.emailAddress ||
                            "U"
                          )
                            .charAt(0)
                            .toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div>
                      <h3 className="font-semibold text-xl text-zh-headline">
                        {user?.firstName} {user?.lastName}
                      </h3>
                      <p className="text-gray-500">
                        {user?.emailAddresses[0]?.emailAddress}
                      </p>
                    </div>
                  </div>

                  {/* Info Grid */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="p-4 glass-feature-card">
                      <div className="flex items-center gap-2 text-gray-400 mb-2">
                        <User className="w-4 h-4" />
                        <p className="text-sm">Full Name</p>
                      </div>
                      <p className="font-medium text-zh-headline">
                        {user?.firstName || "Not set"} {user?.lastName || ""}
                      </p>
                    </div>

                    <div className="p-4 glass-feature-card">
                      <div className="flex items-center gap-2 text-gray-400 mb-2">
                        <Mail className="w-4 h-4" />
                        <p className="text-sm">Email Address</p>
                      </div>
                      <p className="font-medium text-zh-headline truncate">
                        {user?.emailAddresses[0]?.emailAddress || "Not set"}
                      </p>
                    </div>

                    <div className="p-4 glass-feature-card">
                      <div className="flex items-center gap-2 text-gray-400 mb-2">
                        <Calendar className="w-4 h-4" />
                        <p className="text-sm">Member Since</p>
                      </div>
                      <p className="font-medium text-zh-headline">
                        {user?.createdAt
                          ? new Date(user.createdAt).toLocaleDateString(
                              "en-US",
                              {
                                year: "numeric",
                                month: "long",
                                day: "numeric",
                              }
                            )
                          : "N/A"}
                      </p>
                    </div>

                    <div className="p-4 glass-feature-card">
                      <div className="flex items-center gap-2 text-gray-400 mb-2">
                        <Package className="w-4 h-4" />
                        <p className="text-sm">Products Owned</p>
                      </div>
                      <p className="font-medium text-zh-headline">
                        {purchases.length} product
                        {purchases.length !== 1 ? "s" : ""}
                      </p>
                    </div>
                  </div>

                  {/* Account Actions */}
                  <div className="pt-6 border-t border-gray-200/60">
                    <h3 className="font-semibold text-zh-headline mb-4">
                      Account Actions
                    </h3>
                    <div className="flex flex-wrap gap-4">
                      <Button
                        variant="outline"
                        onClick={() => openUserProfile()}
                        className="rounded-full px-6"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Manage Account
                      </Button>
                    </div>
                    <p className="text-sm text-gray-500 mt-3">
                      Update your profile picture, password, and connected
                      accounts via Clerk.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
