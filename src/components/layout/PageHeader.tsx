"use client";

import { motion, useReducedMotion } from "motion/react";
import { Search, LayoutGrid, List, type LucideIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useTopBar } from "@/contexts/TopBarContext";

interface PageHeaderBadge {
  icon: LucideIcon;
  text: string;
  variant?: "green" | "accent" | "default" | "primary";
}

interface PageHeaderProps {
  /** Icon displayed next to the title */
  icon: LucideIcon;
  /** Main title text */
  title: string;
  /** Optional gradient-styled portion of title */
  gradientTitle?: string;
  /** Subtitle / description text */
  subtitle: string;
  /** Optional badge to display (e.g., "Save up to 85%") */
  badge?: PageHeaderBadge;
  /** Placeholder text for search input */
  searchPlaceholder?: string;
  /** Current search value */
  searchValue?: string;
  /** Search change handler */
  onSearchChange?: (value: string) => void;
  /** Show search input */
  showSearch?: boolean;
  /** Current view mode */
  viewMode?: "grid" | "list";
  /** View mode change handler */
  onViewModeChange?: (mode: "grid" | "list") => void;
  /** Show view toggle buttons */
  showViewToggle?: boolean;
  /** Additional content to render in the header */
  children?: React.ReactNode;
}

const badgeVariants = {
  green: "bg-green-50 border-green-200 text-green-700",
  accent: "bg-[#F5A623]/10 border-[#F5A623]/20 text-[#F5A623]",
  primary: "bg-us-primary/10 border-us-primary/20 text-us-primary",
  default: "bg-gray-100 border-gray-200 text-gray-700",
} as const;

export function PageHeader({
  icon: Icon,
  title,
  gradientTitle,
  subtitle,
  badge,
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearchChange,
  showSearch = false,
  viewMode = "grid",
  onViewModeChange,
  showViewToggle = false,
  children,
}: PageHeaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const shouldAnimate = !prefersReducedMotion;
  const { isTopBarVisible } = useTopBar();

  // Check if right side controls should be shown
  const hasControls =
    (showSearch && onSearchChange) || (showViewToggle && onViewModeChange);

  return (
    <div
      className={`relative z-10 glass-hero-section py-2 transition-all duration-300 ${isTopBarVisible ? "pt-30" : "pt-20"}`}
    >
      <motion.div
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        initial={shouldAnimate ? { opacity: 0, y: 20 } : undefined}
        animate={shouldAnimate ? { opacity: 1, y: 0 } : undefined}
        transition={{ duration: 0.5 }}
      >
        <div className="glass-content-card w-full mt-4 mb-4 rounded-2xl max-w-[1440px] mx-auto">
          <div className="p-8">
            <div
              className={`flex flex-col ${hasControls ? "md:flex-row md:items-center md:justify-between" : ""} gap-4`}
            >
              {/* Left side: Icon, Title, Badge, Subtitle */}
              <div className={hasControls ? "" : "max-w-3xl"}>
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <div className="w-10 h-10 rounded-full bg-linear-to-br from-us-primary/10 to-purple-600/10 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-us-primary" />
                  </div>
                  <h1 className="font-heading text-us-headline text-3xl md:text-4xl pb-0.5 font-bold">
                    {title}
                    {gradientTitle && (
                      <>
                        {" "}
                        <span className="gradient-text">{gradientTitle}</span>
                      </>
                    )}
                  </h1>
                  {badge && (
                    <div
                      className={`border rounded-xl px-4 py-2 ${badgeVariants[badge.variant || "default"]}`}
                    >
                      <div className="flex items-center gap-2">
                        <badge.icon className="w-5 h-5" />
                        <span className="font-semibold">{badge.text}</span>
                      </div>
                    </div>
                  )}
                </div>
                <p className="text-(--us-body)/80 text-lg">{subtitle}</p>
              </div>

              {/* Right side: Search & View Toggle (only if controls exist) */}
              {hasControls && (
                <div className="flex items-center gap-2.5">
                  {showSearch && onSearchChange && (
                    <div className="relative w-full md:w-85">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <Input
                        type="text"
                        placeholder={searchPlaceholder}
                        value={searchValue}
                        onChange={(e) => onSearchChange(e.target.value)}
                        className="pl-10 bg-gray-50 border-gray-200"
                      />
                    </div>
                  )}

                  {showViewToggle && onViewModeChange && (
                    <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg">
                      <button
                        onClick={() => onViewModeChange("grid")}
                        className={`p-2 rounded-md transition-colors ${
                          viewMode === "grid"
                            ? "bg-white text-us-headline shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        aria-label="Grid view"
                      >
                        <LayoutGrid className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onViewModeChange("list")}
                        className={`p-2 rounded-md transition-colors ${
                          viewMode === "list"
                            ? "bg-white text-us-headline shadow-sm"
                            : "text-gray-500 hover:text-gray-700"
                        }`}
                        aria-label="List view"
                      >
                        <List className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Optional children (e.g., mobile filter button) */}
            {children}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
