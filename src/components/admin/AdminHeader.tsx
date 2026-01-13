"use client";

import { ReactNode, useState, useRef, useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import Image from "next/image";
import { Search, Calendar, ChevronDown } from "lucide-react";

interface DateRange {
  label: string;
  value: string;
  startDate: Date;
  endDate: Date;
}

interface AdminHeaderProps {
  title: string;
  subtitle?: string;
  showSearch?: boolean;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearch?: (query: string) => void;
  showDateRange?: boolean;
  onDateRangeChange?: (range: DateRange) => void;
  selectedDateRange?: string;
  actions?: ReactNode;
}

// Predefined date ranges
const getDateRanges = (): DateRange[] => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return [
    {
      label: "Today",
      value: "today",
      startDate: today,
      endDate: now,
    },
    {
      label: "Yesterday",
      value: "yesterday",
      startDate: new Date(today.getTime() - 24 * 60 * 60 * 1000),
      endDate: new Date(today.getTime() - 1),
    },
    {
      label: "Last 7 Days",
      value: "last7days",
      startDate: new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000),
      endDate: now,
    },
    {
      label: "This Week",
      value: "thisweek",
      startDate: new Date(today.setDate(today.getDate() - today.getDay())),
      endDate: now,
    },
    {
      label: "This Month",
      value: "thismonth",
      startDate: new Date(now.getFullYear(), now.getMonth(), 1),
      endDate: now,
    },
    {
      label: "Last Month",
      value: "lastmonth",
      startDate: new Date(now.getFullYear(), now.getMonth() - 1, 1),
      endDate: new Date(now.getFullYear(), now.getMonth(), 0),
    },
    {
      label: "This Year",
      value: "thisyear",
      startDate: new Date(now.getFullYear(), 0, 1),
      endDate: now,
    },
    {
      label: "All Time",
      value: "alltime",
      startDate: new Date(2020, 0, 1),
      endDate: now,
    },
  ];
};

export function AdminHeader({
  title,
  subtitle,
  showSearch = false,
  searchPlaceholder = "Search...",
  searchValue = "",
  onSearch,
  showDateRange = false,
  onDateRangeChange,
  selectedDateRange = "thismonth",
  actions,
}: AdminHeaderProps) {
  const { user } = useUser();
  const userName = user?.firstName + " " + user?.lastName;
  const userAvatar = user?.imageUrl;

  const [isDateDropdownOpen, setIsDateDropdownOpen] = useState(false);
  const [localSearchValue, setLocalSearchValue] = useState(searchValue);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const dateRanges = getDateRanges();
  const currentRange =
    dateRanges.find((r) => r.value === selectedDateRange) || dateRanges[4];

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDateDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchChange = (value: string) => {
    setLocalSearchValue(value);
    onSearch?.(value);
  };

  const handleDateRangeSelect = (range: DateRange) => {
    onDateRangeChange?.(range);
    setIsDateDropdownOpen(false);
  };

  return (
    <div className="flex items-center justify-between mb-8">
      {/* Left - Title */}
      <div>
        <h1 className="font-heading text-2xl font-bold text-us-headline">
          {title}
        </h1>
        {subtitle && <p className="text-gray-500 mt-1">{subtitle}</p>}
      </div>

      {/* Right - Search, Date, Profile */}
      <div className="flex items-center gap-4">
        {/* Search */}
        {showSearch && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder={searchPlaceholder}
              value={localSearchValue}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm w-64 focus:outline-none focus:ring-2 focus:ring-us-primary/20 focus:border-us-primary transition-colors"
            />
          </div>
        )}

        {/* Date Range Dropdown */}
        {showDateRange && (
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDateDropdownOpen(!isDateDropdownOpen)}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-600 hover:border-gray-300 transition-colors"
            >
              <Calendar className="w-4 h-4" />
              <span>{currentRange.label}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${isDateDropdownOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isDateDropdownOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-lg border border-gray-100 py-2 z-50">
                {dateRanges.map((range) => (
                  <button
                    key={range.value}
                    onClick={() => handleDateRangeSelect(range)}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-gray-50 transition-colors ${
                      selectedDateRange === range.value
                        ? "text-us-primary font-medium bg-us-primary/5"
                        : "text-gray-600"
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        {actions}

        {/* Admin Profile */}
        <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-medium text-us-headline">{userName}</p>
            <p className="text-xs text-gray-500">Admin</p>
          </div>
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-gray-100">
            {userAvatar ? (
              <Image
                src={userAvatar}
                alt={userName}
                width={40}
                height={40}
                className="object-cover"
              />
            ) : (
              <div className="w-full h-full bg-linear-to-br from-us-primary to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                {userName.charAt(0).toUpperCase()}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Export DateRange type for use in other components
export type { DateRange };
