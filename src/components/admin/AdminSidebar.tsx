"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";

const adminNavItems = [
  { name: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { name: "Analytics", href: "/admin/analytics", icon: BarChart3 },
  { name: "Products", href: "/admin/products", icon: Package },
  { name: "Bundles", href: "/admin/bundles", icon: Boxes },
  { name: "Categories & Formats", href: "/admin/categories", icon: Tag },
  { name: "Discounts", href: "/admin/discounts", icon: Ticket },
  { name: "Orders", href: "/admin/orders", icon: ShoppingCart },
  { name: "Customers", href: "/admin/customers", icon: Users },
  { name: "Segments", href: "/admin/segments", icon: UserCog },
  { name: "Affiliates", href: "/admin/affiliates", icon: Users2 },
  { name: "Reviews", href: "/admin/reviews", icon: Star },
  { name: "Testimonials", href: "/admin/testimonials", icon: MessageSquare },
  { name: "Support Chat", href: "/admin/chat", icon: MessageCircle },
  { name: "Sales Ticker", href: "/admin/sales-ticker", icon: Megaphone },
  { name: "Email Marketing", href: "/admin/email", icon: Mail },
  { name: "Campaigns", href: "/admin/campaigns", icon: Send },
  { name: "Workflows", href: "/admin/workflows", icon: Zap },
  { name: "Drip Campaigns", href: "/admin/drip-campaigns", icon: Layers },
  { name: "Blogs", href: "/admin/blog", icon: PenSquare },
  {
    name: "Business Settings",
    href: "/admin/business-settings",
    icon: Briefcase,
  },
  { name: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname.startsWith(href);
  };

  return (
    <aside className="overflow-auto fixed left-0 top-0 h-screen w-64 bg-[#0B0B0B] text-white p-4 z-50">
      <div className="mb-8">
        <Link href="/">
          <h1 className="font-heading text-xl font-bold">
            <span className="text-[#CB0000]">Zero</span>{" "}
            <span className="text-white">Headache</span>
          </h1>
        </Link>
        <p className="text-gray-400 text-sm">Admin Dashboard</p>
      </div>

      <nav className="space-y-1">
        {adminNavItems.map((item) => (
          <Link key={item.href} href={item.href}>
            <div
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive(item.href)
                  ? "bg-[#CB0000] text-white"
                  : "text-gray-300 hover:bg-gray-800"
              }`}
            >
              <item.icon className="w-5 h-5" />
              {item.name}
            </div>
          </Link>
        ))}
      </nav>

      <div className="mt-2 bottom-6 left-6 right-6">
        <Link href="/">
          <Button
            variant="outline"
            className="w-full border-gray-700 bg-transparent text-gray-300 hover:bg-gray-800 hover:text-white"
          >
            View Store
          </Button>
        </Link>
      </div>
    </aside>
  );
}
