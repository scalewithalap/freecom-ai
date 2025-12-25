"use client";

import { useState } from "react";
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
  Ticket,
  PenSquare,
  Star,
  MessageSquare,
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
} from "lucide-react";
import { Button } from "@/components/ui/button";

const adminNavItems = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Bundles", href: "/admin/bundles", icon: Boxes },
  { name: "Categories & Formats", href: "/admin/categories", icon: Tag },
  { name: "Blogs", href: "/admin/blog", icon: PenSquare },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Customer Segments", href: "/admin/segments", icon: UserCog },
  { name: "Affiliates", href: "/admin/affiliates", icon: Users2 },
  { name: "Support Chat", href: "/admin/chat", icon: MessageCircle },
  { name: "Reviews", href: "/admin/reviews", icon: Star },
  { name: "Testimonials", href: "/admin/testimonials", icon: MessageSquare },
  { name: "Discounts", href: "/admin/discounts", icon: Ticket },
  { name: "Sales Ticker", href: "/admin/sales-ticker", icon: Megaphone },
  { name: "Email Marketing", href: "/admin/email", icon: Mail },
  { name: "Email Campaigns", href: "/admin/campaigns", icon: Send },
  { name: "Email Workflows", href: "/admin/workflows", icon: Zap },
  { name: "Email Drip Campaigns", href: "/admin/drip-campaigns", icon: Layers },
  {
    name: "Business Settings",
    href: "/admin/business-settings",
    icon: Briefcase,
  },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname.startsWith(href);
  };

  return (
    <>
      <aside
        className={`overflow-auto scrollbar-hide fixed left-0 top-0 h-screen bg-white text-[#0B0B0B] p-4 z-50 transition-all duration-300 ease-in-out ${
          isCollapsed ? "w-[80px]" : "w-[265px]"
        }`}
        style={{
          scrollbarWidth: "none",
          msOverflowStyle: "none",
        }}
      >
        {/* Header */}
        <div className={`mb-6 ${isCollapsed ? "px-1 mt-2" : ""}`}>
          <div className="flex items-center gap-2">
            <Link href="/">
              {isCollapsed ? null : (
                <Image
                  src="/Logo.png"
                  alt="Zero Headache"
                  width={512}
                  height={0}
                  className="h-12 w-auto"
                />
              )}
            </Link>

            {/* Collapse Toggle Button */}
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="absolute right-5 w-6 h-6 bg-[#CB0000] hover:bg-[#6900FF] rounded-full flex items-center justify-center transition-colors shadow-lg z-50"
              title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4 text-white" />
              ) : (
                <ChevronLeft className="w-4 h-4 text-white" />
              )}
            </button>
          </div>
        </div>

        {/* Navigation */}
        <nav className="space-y-1">
          {adminNavItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <div
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors relative group ${
                  isActive(item.href)
                    ? "bg-[#CB0000] text-white"
                    : "text-gray-900 hover:bg-gray-300"
                } ${isCollapsed ? "justify-center px-3" : ""}`}
                title={isCollapsed ? item.name : undefined}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {!isCollapsed && <span className="truncate">{item.name}</span>}

                {/* Tooltip for collapsed state */}
                {isCollapsed && (
                  <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-sm rounded-md whitespace-nowrap opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 pointer-events-none">
                    {item.name}
                  </div>
                )}
              </div>
            </Link>
          ))}
        </nav>

        {/* View Store Button */}
        <div className="mt-2 bottom-6 left-6 right-6">
          <Link href="/">
            <Button
              variant="outline"
              className={`w-full border-gray-700 bg-transparent text-gray-300 hover:bg-gray-800 hover:text-white ${
                isCollapsed ? "px-2" : ""
              }`}
              title={isCollapsed ? "View Store" : undefined}
            >
              {isCollapsed ? "🏪" : "View Store"}
            </Button>
          </Link>
        </div>
      </aside>

      {/* Spacer div to push main content - exported as CSS class utility */}
      <style jsx global>{`
        .admin-main-content {
          margin-left: ${isCollapsed ? "72px" : "250px"};
          transition: margin-left 0.3s ease-in-out;
        }
      `}</style>
    </>
  );
}

// Export collapsed state width for use in other components
export const SIDEBAR_WIDTH_EXPANDED = "250px";
export const SIDEBAR_WIDTH_COLLAPSED = "72px";
