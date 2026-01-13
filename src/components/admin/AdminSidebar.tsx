"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Users,
  Settings,
  Mail,
  Tag,
  PenSquare,
  Star,
  MessageCircle,
  BarChart3,
  Megaphone,
  Users2,
  Zap,
  Layers,
  Send,
  UserCog,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Ticket,
  ShoppingBasket,
  ClipboardList,
  Search,
  MessageSquareCode,
  MessageSquareText,
  GlobeIcon,
  Sparkles,
  Brain,
  BookOpen,
  HelpCircle,
  Bell,
  CircleDollarSign,
  Coins,
  LayoutList,
} from "lucide-react";
import { useClerk } from "@clerk/nextjs";
import { PremiumTooltip } from "@/components/ui/tooltip";
import { siteConfig } from "@/lib/site-config";

// Navigation structure with groups
const navGroups = [
  {
    label: "Menu",
    items: [
      { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
      { name: "All Orders", href: "/admin/orders", icon: ShoppingCart },
    ],
  },
  {
    label: "CMS",
    items: [
      { name: "Products", href: "/admin/products", icon: Package },
      { name: "Bundles", href: "/admin/bundles", icon: Boxes },
      { name: "Categories & Formats", href: "/admin/categories", icon: Tag },
      { name: "Blogs", href: "/admin/blog", icon: PenSquare },
      { name: "FAQs", href: "/admin/faqs", icon: HelpCircle },
    ],
  },
  {
    label: "Analytics",
    items: [
      { name: "Search Analytics", href: "/admin/search", icon: Search },
      {
        name: "Abandoned Carts",
        href: "/admin/abandoned-carts",
        icon: ShoppingBasket,
      },
      {
        name: "Performance Analytics",
        href: "/admin/analytics",
        icon: BarChart3,
      },
    ],
  },
  {
    label: "Users",
    items: [
      { name: "Customers", href: "/admin/customers", icon: Users },
      { name: "Affiliates", href: "/admin/affiliates", icon: Users2 },
      { name: "Support Chat", href: "/admin/chat", icon: MessageCircle },
      { name: "Customer Segments", href: "/admin/segments", icon: UserCog },
    ],
  },
  {
    label: "AI & Subscriptions",
    items: [
      {
        name: "AI Studio Content",
        href: "/admin/content-types",
        icon: Sparkles,
      },
      {
        name: "AI Features & Credits",
        href: "/admin/ai-features",
        icon: LayoutList,
      },
      {
        name: "AI Prompt Library",
        href: "/admin/ai-prompts",
        icon: BookOpen,
      },
      {
        name: "AI Knowledge Base",
        href: "/admin/ai-knowledge-base",
        icon: Brain,
      },
      {
        name: "Subscription Plans",
        href: "/admin/subscriptions",
        icon: CircleDollarSign,
      },
      {
        name: "Credit Packs",
        href: "/admin/subscriptions/credit-packs",
        icon: Coins,
      },
    ],
  },
  {
    label: "Marketing",
    items: [
      { name: "Customer Reviews", href: "/admin/reviews", icon: Star },
      {
        name: "Mock Testimonials",
        href: "/admin/testimonials",
        icon: MessageSquareCode,
      },
      { name: "Discounts", href: "/admin/discounts", icon: Ticket },
      { name: "Announcements", href: "/admin/announcements", icon: Bell },
      { name: "Sales Ticker", href: "/admin/sales-ticker", icon: Megaphone },
      { name: "Popups", href: "/admin/popups", icon: MessageSquareText },

      { name: "Email Marketing", href: "/admin/email", icon: Mail },
      { name: "Email Campaigns", href: "/admin/campaigns", icon: Send },
      { name: "Email Workflows", href: "/admin/workflows", icon: Zap },
      {
        name: "Drip Campaigns",
        href: "/admin/drip-campaigns",
        icon: Layers,
      },
    ],
  },
  {
    label: "Settings",
    items: [
      {
        name: "Business Settings",
        href: "/admin/business-settings",
        icon: Briefcase,
      },
      { name: "Site Settings", href: "/admin/settings", icon: Settings },
      { name: "Audit Logs", href: "/admin/audit-logs", icon: ClipboardList },
    ],
  },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const sidebarRef = useRef<HTMLElement>(null);
  const activeItemRef = useRef<HTMLAnchorElement>(null);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    // Initialize from localStorage if available (client-side only)
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("admin_sidebar_collapsed");
      return saved === "true";
    }
    return false;
  });
  const { signOut } = useClerk();
  const [permissions, setPermissions] = useState<string[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    fetch("/api/admin/auth")
      .then((r) => r.json())
      .then((d) => {
        if (d.isAdmin) {
          setIsAdmin(true);
          if (d.permissions) {
            setPermissions(d.permissions);
          } else {
            // Legacy or Super Admin without explicit permission array means ALL
            setPermissions(["*"]);
          }
        }
      });
  }, []);

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    // Exact match for subscription plans page (to avoid matching sub-routes)
    if (href === "/admin/subscriptions") {
      return pathname === "/admin/subscriptions";
    }
    // For credit-packs and knowledge-base, use exact match
    if (href === "/admin/subscriptions/credit-packs") {
      return pathname === "/admin/subscriptions/credit-packs";
    }
    if (href === "/admin/subscriptions/knowledge-base") {
      return pathname === "/admin/subscriptions/knowledge-base";
    }
    return pathname.startsWith(href);
  };

  const handleLogout = () => {
    signOut({ redirectUrl: "/" });
  };

  // Persist collapsed state to localStorage
  useEffect(() => {
    localStorage.setItem("admin_sidebar_collapsed", String(isCollapsed));
  }, [isCollapsed]);

  // Dynamically update CSS variable for main content margin
  useEffect(() => {
    document.documentElement.style.setProperty(
      "--admin-sidebar-width",
      isCollapsed ? "80px" : "265px"
    );
  }, [isCollapsed]);

  // Scroll active nav item into view when pathname changes
  useEffect(() => {
    // Small delay to ensure DOM is ready
    const timer = setTimeout(() => {
      if (activeItemRef.current && sidebarRef.current) {
        activeItemRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <>
      <aside
        ref={sidebarRef}
        className={`overflow-auto scrollbar-hide fixed left-0 top-0 h-screen bg-white border-r border-gray-100 p-4 z-50 transition-all duration-300 ease-in-out flex flex-col ${
          isCollapsed ? "w-[80px]" : "w-[265px]"
        }`}
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {/* Header */}
        <div className={`mb-6 ${isCollapsed ? "px-1 mt-2" : ""}`}>
          <div className="flex items-center justify-between">
            {!isCollapsed ? (
              <Link href="/admin/">
                <Image
                  src="/logo.png"
                  alt={siteConfig.name}
                  width={512}
                  height={0}
                  className="h-12 w-auto"
                />
              </Link>
            ) : null}

            {/* Collapse Toggle Button */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="ml-1.5 w-7 h-7 bg-gray-100 hover:bg-gray-200 rounded-lg flex items-center justify-center transition-colors"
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

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-6 pb-2">
          {navGroups.map((group) => (
            <div key={group.label}>
              {/* Group Label */}
              {!isCollapsed && (
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider px-4 mb-2">
                  {group.label}
                </p>
              )}

              {/* Group Items */}
              <div>
                {group.items.map((item) => {
                  // Permission Check
                  // Simple mapping:
                  // /admin/settings -> settings.manage
                  // /admin/orders -> orders.view
                  // /admin/team -> team.manage
                  // If permissions includes '*', allow all.

                  if (!permissions.includes("*")) {
                    if (
                      item.href.includes("settings") &&
                      !permissions.includes("settings.manage")
                    )
                      return null;
                    if (
                      item.href.includes("orders") &&
                      !permissions.includes("orders.view") &&
                      !permissions.includes("orders.manage")
                    )
                      return null;
                    if (
                      item.href.includes("products") &&
                      !permissions.includes("products.manage")
                    )
                      return null;
                    if (
                      item.href.includes("team") &&
                      !permissions.includes("team.manage")
                    )
                      return null;
                    // Add more mappings as needed or implement a robust permission map
                  }

                  const itemIsActive = isActive(item.href);
                  const NavLink = (
                    <Link
                      key={item.href}
                      href={item.href}
                      ref={itemIsActive ? activeItemRef : null}
                    >
                      <div
                        className={`flex items-center mt-1.5 mb-1.5 gap-2 px-4 py-2.5 rounded-md transition-all duration-200 relative group ${
                          itemIsActive
                            ? "bg-us-primary text-white shadow-sm font-bold"
                            : "text-gray-700 hover:bg-gray-100 hover:text-gray-900 font-semibold"
                        } ${isCollapsed ? "justify-center px-2" : ""}`}
                      >
                        <item.icon
                          className={`w-5 h-5 shrink-0 ${itemIsActive ? "" : "text-gray-600"}`}
                        />
                        {!isCollapsed && (
                          <span className="text-[15px] truncate">
                            {item.name}
                          </span>
                        )}
                      </div>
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
              </div>
            </div>
          ))}
        </nav>

        {/* Bottom Actions */}
        <div className="pt-2 border-t border-gray-100">
          {/* View Store */}
          {isCollapsed && (
            <PremiumTooltip description="View Store" side="right" size="lg">
              <Link href="/" target="_blank">
                <div
                  className="flex items-center mt-1.5 mb-1.5 gap-2 px-4 py-2.5 rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors
                   justify-center"
                >
                  <GlobeIcon className="w-5 h-5 shrink-0 text-gray-600" />
                </div>
              </Link>
            </PremiumTooltip>
          )}
          {!isCollapsed && (
            <Link href="/" target="_blank">
              <div className="flex items-center gap-2 px-4 py-2.5 rounded-md text-gray-600 hover:bg-gray-100 hover:text-gray-900 transition-colors">
                <GlobeIcon className="w-5 h-5 shrink-0 text-gray-600" />

                <span className="text-[15px] font-semibold">View Store</span>
              </div>
            </Link>
          )}

          {/* Log Out */}
          {isCollapsed && (
            <PremiumTooltip description="Log out" side="right" size="lg">
              <button
                onClick={handleLogout}
                className="w-full flex items-center mt-1.5 mb-1.5 gap-2 px-4 py-2.5 rounded-md text-us-primary hover:bg-red-100 transition-colors justify-center"
              >
                <LogOut className="w-5 h-5 shrink-0" />
              </button>
            </PremiumTooltip>
          )}
          {!isCollapsed && (
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 px-4 py-2.5 rounded-md text-us-primary hover:bg-red-100 transition-colors"
            >
              <LogOut className="w-5 h-5 shrink-0" />
              <span className="text-[15px] font-semibold">Log out</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}

// Export collapsed state width for use in other components
export const SIDEBAR_WIDTH_EXPANDED = "265px";
export const SIDEBAR_WIDTH_COLLAPSED = "80px";
