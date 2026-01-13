"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useUser, useClerk } from "@clerk/nextjs";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  Download,
  ShoppingBag,
  CreditCard,
  Heart,
  User,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  description?: string;
}

const navItems: NavItem[] = [
  {
    href: "/account/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Overview & analytics",
  },
  {
    href: "/account/downloads",
    label: "Downloads",
    icon: Download,
    description: "Your purchased files",
  },
  {
    href: "/account/orders",
    label: "Orders",
    icon: ShoppingBag,
    description: "Purchase history",
  },
  {
    href: "/account/billing",
    label: "Billing",
    icon: CreditCard,
    description: "Subscription & payments",
  },
  {
    href: "/account/saved",
    label: "Saved",
    icon: Heart,
    description: "Wishlist items",
  },
  {
    href: "/account/profile",
    label: "Profile",
    icon: User,
    description: "Your information",
  },
  {
    href: "/account/settings",
    label: "Settings",
    icon: Settings,
    description: "Preferences",
  },
];

export function AccountNav() {
  const pathname = usePathname();
  const { user } = useUser();
  const { signOut } = useClerk();

  const handleSignOut = () => {
    signOut({ redirectUrl: "/" });
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-28 glass-content-card p-4 space-y-4">
          {/* User Info */}
          <div className="flex items-center gap-3 p-3 glass-feature-card">
            <div className="relative w-10 h-10 bg-linear-to-br from-us-primary to-purple-600 rounded-full flex items-center justify-center overflow-hidden shrink-0">
              {user?.imageUrl ? (
                <Image
                  src={user.imageUrl}
                  alt={user.firstName || "User"}
                  width={40}
                  height={40}
                  className="object-cover w-full h-full"
                />
              ) : (
                <span className="text-white font-heading font-bold text-sm">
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
            <div className="min-w-0">
              <p className="font-semibold text-us-headline truncate">
                {user?.firstName || "User"}
              </p>
              <p className="text-xs text-gray-500 truncate">
                {user?.emailAddresses[0]?.emailAddress}
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/account/dashboard" &&
                  pathname.startsWith(item.href));
              const Icon = item.icon;

              return (
                <Link key={item.href} href={item.href}>
                  <motion.div
                    className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                      isActive
                        ? "bg-us-primary text-white shadow-md"
                        : "text-gray-600 hover:bg-gray-100 hover:text-us-headline"
                    }`}
                    whileHover={{ x: isActive ? 0 : 4 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <Icon
                      className={`w-5 h-5 ${
                        isActive
                          ? "text-white"
                          : "text-gray-400 group-hover:text-us-primary"
                      }`}
                    />
                    <span className="font-medium flex-1">{item.label}</span>
                    {isActive && <ChevronRight className="w-4 h-4" />}
                  </motion.div>
                </Link>
              );
            })}
          </nav>

          {/* Sign Out */}
          <div className="pt-4 border-t border-gray-200/60">
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span className="font-medium">Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Horizontal Navigation */}
      <div className="lg:hidden mb-6 -mx-4 px-4 overflow-x-auto scrollbar-hide">
        <div className="flex gap-2 pb-2 min-w-max">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/account/dashboard" &&
                pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-full whitespace-nowrap transition-all ${
                    isActive
                      ? "bg-us-primary text-white shadow-md"
                      : "bg-white/80 text-gray-600 hover:bg-gray-100 border border-gray-200"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="font-medium text-sm">{item.label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default AccountNav;
