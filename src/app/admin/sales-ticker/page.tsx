"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import {
  Loader2,
  AlertCircle,
  Trash2,
  Plus,
  ShoppingBag,
  MapPin,
  Settings,
  Sparkles,
  Clock,
  MonitorSmartphone,
  Eye,
  EyeOff,
  Copy,
  CheckCircle2,
  Play,
  Pause,
  RefreshCw,
  Boxes,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { toast } from "sonner";
import { useClickOutside } from "@/hooks/useClickOutside";

interface TickerEntry {
  id: string;
  location: string;
  product_name: string;
  is_active: boolean;
  created_at: string;
}

interface TickerSettings {
  enabled: boolean;
  show_real_orders: boolean;
  show_fake_orders: boolean;
  interval_seconds: number;
  display_duration_seconds: number;
  position: string;
  animation_style: string;
  max_notifications_per_session: number;
  hide_on_mobile: boolean;
  hide_on_product_page: boolean;
  custom_message_template: string | null;
}

const defaultSettings: TickerSettings = {
  enabled: true,
  show_real_orders: true,
  show_fake_orders: true,
  interval_seconds: 6,
  display_duration_seconds: 4,
  position: "bottom-left",
  animation_style: "slide",
  max_notifications_per_session: 20,
  hide_on_mobile: false,
  hide_on_product_page: false,
  custom_message_template: null,
};

const positions = [
  { value: "bottom-left", label: "Bottom Left" },
  { value: "bottom-right", label: "Bottom Right" },
  { value: "top-left", label: "Top Left" },
  { value: "top-right", label: "Top Right" },
];

const animationStyles = [
  { value: "slide", label: "Slide" },
  { value: "fade", label: "Fade" },
  { value: "bounce", label: "Bounce" },
];

const bulkLocations = [
  "New York",
  "San Francisco",
  "Tokyo",
  "Singapore",
  "Los Angeles",
  "London",
  "Paris",
  "Hong Kong",
  "Sydney",
  "Chicago",
  "Milan",
  "Beijing",
  "Osaka",
  "Shanghai",
  "Toronto",
  "Melbourne",
  "Houston",
  "Dubai",
  "Frankfurt",
  "Zurich",
  "Dallas",
  "Geneva",
  "Munich",
  "Seoul",
  "Amsterdam",
  "Mumbai",
  "Shenzhen",
  "Vancouver",
  "Boston",
  "Seattle",
  "Miami",
  "Rome",
  "Austin",
  "Hangzhou",
  "Perth",
  "Stockholm",
  "Taipei",
  "Delhi",
  "Vienna",
  "Washington D.C.",
  "Brussels",
  "Philadelphia",
  "Atlanta",
  "San Diego",
  "Phoenix",
  "Las Vegas",
  "Manchester",
  "Nice",
  "Guangzhou",
  "Lisbon",
];

export default function SalesTickerAdmin() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [tickerEntries, setTickerEntries] = useState<TickerEntry[]>([]);
  const [tickerSettings, setTickerSettings] =
    useState<TickerSettings>(defaultSettings);
  const [tickerLoading, setTickerLoading] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  // Single notification form
  const [newLocation, setNewLocation] = useState("");
  const [newProductName, setNewProductName] = useState("");
  const [addingEntry, setAddingEntry] = useState(false);

  // Bulk notifications form
  const [bulkProductName, setBulkProductName] = useState("");
  const [bulkCount, setBulkCount] = useState(5);
  const [addingBulk, setAddingBulk] = useState(false);

  // Products and Bundles list for dropdown
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);
  const [bundles, setBundles] = useState<{ id: string; name: string }[]>([]);

  // Dropdown open states
  const [isProductDropdownOpen, setIsProductDropdownOpen] = useState(false);
  const [isBulkDropdownOpen, setIsBulkDropdownOpen] = useState(false);

  // Refs for dropdown click-outside detection
  const productDropdownRef = useRef<HTMLDivElement>(null);
  const bulkDropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdowns when clicking outside
  useClickOutside(
    productDropdownRef,
    () => setIsProductDropdownOpen(false),
    isProductDropdownOpen
  );
  useClickOutside(
    bulkDropdownRef,
    () => setIsBulkDropdownOpen(false),
    isBulkDropdownOpen
  );

  // WYSIWYG Preview state
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(true);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewIndex, setPreviewIndex] = useState(0);
  const [isPreviewVisible, setIsPreviewVisible] = useState(false);
  const [isPreviewAnimating, setIsPreviewAnimating] = useState(false);

  const fetchTickerData = async () => {
    setTickerLoading(true);
    try {
      const res = await fetch("/api/admin/sales-ticker");
      if (res.ok) {
        const data = await res.json();
        setTickerEntries(data.entries || []);
        setTickerSettings({ ...defaultSettings, ...data.settings });
      }
    } catch (error) {
      console.error("Error fetching ticker:", error);
    }
    setTickerLoading(false);
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch("/api/admin/products");
      if (res.ok) {
        const data = await res.json();
        setProducts(
          (data.products || []).map((p: { id: string; name: string }) => ({
            id: p.id,
            name: p.name,
          }))
        );
      }
    } catch (error) {
      console.error("Error fetching products:", error);
    }
  };

  const fetchBundles = async () => {
    try {
      const res = await fetch("/api/bundles");
      if (res.ok) {
        const data = await res.json();
        setBundles(
          (data.bundles || []).map((b: { id: string; name: string }) => ({
            id: b.id,
            name: b.name,
          }))
        );
      }
    } catch (error) {
      console.error("Error fetching bundles:", error);
    }
  };

  useEffect(() => {
    async function checkAdmin() {
      try {
        const authRes = await fetch("/api/admin/auth");
        const authData = await authRes.json();

        if (!authData.isAdmin) {
          setIsAdmin(false);
          setLoading(false);
          return;
        }

        setIsAdmin(true);
        await fetchTickerData();
        await Promise.all([fetchProducts(), fetchBundles()]);
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }

      setLoading(false);
    }

    checkAdmin();
  }, []);

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/sales-ticker", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: tickerSettings }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to save settings");
      }

      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
      toast.success("Settings saved successfully!");
    } catch (error) {
      console.error("Error saving settings:", error);
      toast.error(
        error instanceof Error ? error.message : "Failed to save settings"
      );
    }
    setSavingSettings(false);
  };

  const handleAddEntry = async () => {
    if (!newLocation.trim() || !newProductName.trim()) return;

    setAddingEntry(true);
    try {
      const res = await fetch("/api/admin/sales-ticker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          location: newLocation.trim(),
          product_name: newProductName.trim(),
        }),
      });

      if (res.ok) {
        const { entry } = await res.json();
        setTickerEntries([entry, ...tickerEntries]);
        setNewLocation("");
        setNewProductName("");
      }
    } catch (error) {
      console.error("Error adding entry:", error);
    }
    setAddingEntry(false);
  };

  const handleBulkAdd = async () => {
    if (!bulkProductName.trim() || bulkCount < 1) return;

    setAddingBulk(true);
    try {
      // Randomly select locations and add entries
      const shuffledLocations = [...bulkLocations].sort(
        () => Math.random() - 0.5
      );
      const selectedLocations = shuffledLocations.slice(
        0,
        Math.min(bulkCount, bulkLocations.length)
      );

      const newEntries: TickerEntry[] = [];
      for (const location of selectedLocations) {
        const res = await fetch("/api/admin/sales-ticker", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            location,
            product_name: bulkProductName.trim(),
          }),
        });

        if (res.ok) {
          const { entry } = await res.json();
          newEntries.push(entry);
        }
      }

      setTickerEntries([...newEntries, ...tickerEntries]);
      setBulkProductName("");
      setBulkCount(5);
    } catch (error) {
      console.error("Error bulk adding:", error);
    }
    setAddingBulk(false);
  };

  const handleDeleteEntry = async (entryId: string) => {
    try {
      await fetch(`/api/admin/sales-ticker?id=${entryId}`, {
        method: "DELETE",
      });
      setTickerEntries(tickerEntries.filter((e) => e.id !== entryId));
    } catch (error) {
      console.error("Error deleting entry:", error);
    }
  };

  const handleDeleteAll = async () => {
    if (
      !confirm(
        `Are you sure you want to delete all ${tickerEntries.length} fake notifications?`
      )
    )
      return;

    try {
      for (const entry of tickerEntries) {
        await fetch(`/api/admin/sales-ticker?id=${entry.id}`, {
          method: "DELETE",
        });
      }
      setTickerEntries([]);
    } catch (error) {
      console.error("Error deleting all:", error);
    }
  };

  const handleToggleEntry = async (entryId: string, isActive: boolean) => {
    try {
      await fetch("/api/admin/sales-ticker", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ entryId, is_active: isActive }),
      });
      setTickerEntries(
        tickerEntries.map((e) =>
          e.id === entryId ? { ...e, is_active: isActive } : e
        )
      );
    } catch (error) {
      console.error("Error toggling entry:", error);
    }
  };

  // WYSIWYG Preview: Sample notifications for preview
  const previewNotifications = [
    {
      id: "preview-1",
      location: "New York",
      product_name:
        tickerEntries[0]?.product_name || products[0]?.name || "Sample Product",
      image_url: null,
      item_type: "product" as const,
    },
    {
      id: "preview-2",
      location: "London",
      product_name:
        tickerEntries[1]?.product_name ||
        products[1]?.name ||
        "Another Product",
      image_url: null,
      item_type: "product" as const,
    },
    {
      id: "preview-3",
      location: "Tokyo",
      product_name:
        tickerEntries[2]?.product_name || products[2]?.name || "Third Product",
      image_url: null,
      item_type: "bundle" as const,
    },
  ];

  // WYSIWYG Preview animation effect
  useEffect(() => {
    if (!isPreviewPlaying || !tickerSettings.enabled) {
      setIsPreviewVisible(false);
      return;
    }

    const displayDuration =
      (tickerSettings.display_duration_seconds || 4) * 1000;
    const intervalDuration = (tickerSettings.interval_seconds || 6) * 1000;

    // Show notification
    setIsPreviewAnimating(true);
    setIsPreviewVisible(true);

    // Hide after display duration
    const hideTimeout = setTimeout(() => {
      setIsPreviewAnimating(false);
      setTimeout(() => {
        setIsPreviewVisible(false);
        // After interval, show next
        setTimeout(() => {
          setPreviewIndex((prev) => (prev + 1) % previewNotifications.length);
        }, intervalDuration);
      }, 300);
    }, displayDuration);

    return () => clearTimeout(hideTimeout);
  }, [
    previewKey,
    previewIndex,
    isPreviewPlaying,
    tickerSettings.enabled,
    tickerSettings.display_duration_seconds,
    tickerSettings.interval_seconds,
    previewNotifications.length,
  ]);

  // Reset preview when settings change
  const resetPreview = useCallback(() => {
    setPreviewKey((k) => k + 1);
    setPreviewIndex(0);
    setIsPreviewVisible(false);
    setTimeout(() => setIsPreviewPlaying(true), 100);
  }, []);

  // Position classes for preview
  const previewPositionClasses: Record<string, string> = {
    "bottom-left": "bottom-4 left-4",
    "bottom-right": "bottom-4 right-4",
    "top-left": "top-4 left-4",
    "top-right": "top-4 right-4",
  };

  // Get animation classes for preview
  const getPreviewAnimationClasses = () => {
    const baseVisible = "opacity-100 transform";
    const baseHidden = "opacity-0 transform";

    if (!isPreviewAnimating) {
      switch (tickerSettings.animation_style) {
        case "slide":
          return `${baseHidden} ${tickerSettings.position.includes("bottom") ? "translate-y-4" : "-translate-y-4"}`;
        case "bounce":
          return `${baseHidden} scale-75`;
        case "fade":
        default:
          return baseHidden;
      }
    }

    switch (tickerSettings.animation_style) {
      case "slide":
        return `${baseVisible} translate-y-0`;
      case "bounce":
        return `${baseVisible} scale-100`;
      case "fade":
      default:
        return baseVisible;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-zh-primary animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-lg">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="font-heading text-2xl font-bold mb-2">
            Access Denied
          </h1>
          <Link href="/">
            <Button className="bg-zh-primary hover:bg-purple-600 text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <AdminSidebar />

      <main className="admin-main-content p-8">
        <AdminHeader
          title="Live Sales Ticker"
          subtitle="Manage social proof notifications to boost conversions"
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Master Controls */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-linear-to-br from-zh-primary/10 to-purple-600/10 rounded-lg flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5 text-zh-primary" />
                  </div>
                  <div>
                    <h2 className="font-heading font-bold text-xl">
                      Enable Sales Ticker
                    </h2>
                    <p className="text-gray-500 text-sm">
                      Show notifications to visitors
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-medium ${tickerSettings.enabled ? "text-green-600" : "text-gray-400"}`}
                  >
                    {tickerSettings.enabled ? "Active" : "Inactive"}
                  </span>
                  <Switch
                    checked={tickerSettings.enabled}
                    onCheckedChange={(enabled) =>
                      setTickerSettings({ ...tickerSettings, enabled })
                    }
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-gray-700">
                      Show Real Orders
                    </Label>
                    <Switch
                      checked={tickerSettings.show_real_orders}
                      onCheckedChange={(show_real_orders) =>
                        setTickerSettings({
                          ...tickerSettings,
                          show_real_orders,
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Display actual recent purchases
                  </p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm font-medium text-gray-700">
                      Show Fake Notifications
                    </Label>
                    <Switch
                      checked={tickerSettings.show_fake_orders}
                      onCheckedChange={(show_fake_orders) =>
                        setTickerSettings({
                          ...tickerSettings,
                          show_fake_orders,
                        })
                      }
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Display admin-created entries
                  </p>
                </div>
              </div>
            </div>

            {/* Timing Settings */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <Clock className="w-5 h-5 text-purple-600" />
                <h2 className="font-heading font-bold text-lg">
                  Timing & Display
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label className="text-sm font-medium text-gray-700">
                    Interval Between Notifications
                  </Label>
                  <div className="flex items-center gap-3 mt-2">
                    <input
                      type="range"
                      min="3"
                      max="30"
                      value={tickerSettings.interval_seconds}
                      onChange={(e) =>
                        setTickerSettings({
                          ...tickerSettings,
                          interval_seconds: parseInt(e.target.value),
                        })
                      }
                      className="flex-1"
                    />
                    <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded min-w-[60px] text-center">
                      {tickerSettings.interval_seconds}s
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Time between each notification (3-30 seconds)
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700">
                    Display Duration
                  </Label>
                  <div className="flex items-center gap-3 mt-2">
                    <input
                      type="range"
                      min="2"
                      max="10"
                      value={tickerSettings.display_duration_seconds}
                      onChange={(e) =>
                        setTickerSettings({
                          ...tickerSettings,
                          display_duration_seconds: parseInt(e.target.value),
                        })
                      }
                      className="flex-1"
                    />
                    <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded min-w-[60px] text-center">
                      {tickerSettings.display_duration_seconds}s
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    How long each notification is visible (2-10 seconds)
                  </p>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700">
                    Max Per Session
                  </Label>
                  <div className="flex items-center gap-3 mt-2">
                    <input
                      type="range"
                      min="0"
                      max="50"
                      value={tickerSettings.max_notifications_per_session}
                      onChange={(e) =>
                        setTickerSettings({
                          ...tickerSettings,
                          max_notifications_per_session: parseInt(
                            e.target.value
                          ),
                        })
                      }
                      className="flex-1"
                    />
                    <span className="text-sm font-mono bg-gray-100 px-2 py-1 rounded min-w-[60px] text-center">
                      {tickerSettings.max_notifications_per_session || "∞"}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Limit notifications per user (0 = unlimited)
                  </p>
                </div>
              </div>
            </div>

            {/* Position & Animation */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-5 h-5 text-purple-600" />
                <h2 className="font-heading font-bold text-lg">
                  Position & Animation
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Position
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {positions.map((pos) => (
                      <button
                        key={pos.value}
                        onClick={() =>
                          setTickerSettings({
                            ...tickerSettings,
                            position: pos.value,
                          })
                        }
                        className={`p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          tickerSettings.position === pos.value
                            ? "border-zh-primary bg-zh-primary/5 text-zh-primary"
                            : "border-gray-200 hover:border-gray-300 text-gray-600"
                        }`}
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-3 block">
                    Animation Style
                  </Label>
                  <div className="flex gap-2">
                    {animationStyles.map((anim) => (
                      <button
                        key={anim.value}
                        onClick={() =>
                          setTickerSettings({
                            ...tickerSettings,
                            animation_style: anim.value,
                          })
                        }
                        className={`flex-1 p-3 rounded-lg border-2 text-sm font-medium transition-all ${
                          tickerSettings.animation_style === anim.value
                            ? "border-purple-600 bg-purple-600/5 text-purple-600"
                            : "border-gray-200 hover:border-gray-300 text-gray-600"
                        }`}
                      >
                        {anim.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Advanced Options */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-3 mb-6">
                <Settings className="w-5 h-5 text-purple-600" />
                <h2 className="font-heading font-bold text-lg">
                  Advanced Options
                </h2>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <MonitorSmartphone className="w-5 h-5 text-gray-500" />
                    <div>
                      <Label className="text-sm font-medium text-gray-700">
                        Hide on Mobile
                      </Label>
                      <p className="text-xs text-gray-500">
                        Don&apos;t show ticker on small screens
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={tickerSettings.hide_on_mobile}
                    onCheckedChange={(hide_on_mobile) =>
                      setTickerSettings({ ...tickerSettings, hide_on_mobile })
                    }
                  />
                </div>

                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Eye className="w-5 h-5 text-gray-500" />
                    <div>
                      <Label className="text-sm font-medium text-gray-700">
                        Hide on Product Pages
                      </Label>
                      <p className="text-xs text-gray-500">
                        Let users focus when viewing products
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={tickerSettings.hide_on_product_page}
                    onCheckedChange={(hide_on_product_page) =>
                      setTickerSettings({
                        ...tickerSettings,
                        hide_on_product_page,
                      })
                    }
                  />
                </div>
              </div>

              {/* Save Button */}
              <div className="mt-6 pt-6 border-t">
                <Button
                  onClick={handleSaveSettings}
                  disabled={savingSettings}
                  className="w-full bg-zh-primary hover:bg-purple-600"
                >
                  {savingSettings ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : settingsSaved ? (
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                  ) : null}
                  {settingsSaved ? "Settings Saved!" : "Save All Settings"}
                </Button>
              </div>
            </div>
          </div>

          {/* Right Column - WYSIWYG Preview & Notifications */}
          <div className="space-y-6">
            {/* WYSIWYG Live Preview */}
            <div className="bg-white rounded-xl p-6 shadow-sm top-4">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-linear-to-br from-zh-primary/10 to-purple-600/10 rounded-lg flex items-center justify-center">
                    <Eye className="w-4 h-4 text-zh-primary" />
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-lg">
                      Live Preview
                    </h3>
                    <p className="text-xs text-gray-500">
                      Real-time visualization
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsPreviewPlaying(!isPreviewPlaying)}
                    className={`p-2 rounded-lg transition-colors ${
                      isPreviewPlaying
                        ? "bg-green-100 text-green-600 hover:bg-green-200"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                    title={isPreviewPlaying ? "Pause" : "Play"}
                  >
                    {isPreviewPlaying ? (
                      <Pause className="w-4 h-4" />
                    ) : (
                      <Play className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    onClick={resetPreview}
                    className="p-2 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
                    title="Reset preview"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Preview Container */}
              <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-4/3 min-h-[250px]">
                {/* Screen mockup */}
                <div className="absolute inset-0 bg-linear-to-br from-gray-800 to-gray-900 p-3">
                  {/* Browser frame */}
                  <div className="w-full h-full bg-gray-100 rounded-lg overflow-hidden relative">
                    {/* Fake browser content */}
                    <div className="absolute inset-0 bg-linear-to-br from-gray-50 to-gray-100 p-4">
                      <div className="h-4 w-32 bg-gray-300 rounded mb-3"></div>
                      <div className="h-3 w-48 bg-gray-200 rounded mb-2"></div>
                      <div className="h-3 w-40 bg-gray-200 rounded"></div>
                    </div>

                    {/* Position indicator */}
                    <div className="absolute inset-2 border-2 border-dashed border-gray-300 rounded pointer-events-none">
                      {[
                        "bottom-left",
                        "bottom-right",
                        "top-left",
                        "top-right",
                      ].map((pos) => (
                        <div
                          key={pos}
                          className={`absolute w-3 h-3 rounded-full transition-all ${
                            tickerSettings.position === pos
                              ? "bg-zh-primary ring-2 ring-zh-primary/30"
                              : "bg-gray-300"
                          } ${
                            pos === "bottom-left"
                              ? "bottom-1 left-1"
                              : pos === "bottom-right"
                                ? "bottom-1 right-1"
                                : pos === "top-left"
                                  ? "top-1 left-1"
                                  : "top-1 right-1"
                          }`}
                        />
                      ))}
                    </div>

                    {/* Ticker Preview Notification */}
                    {tickerSettings.enabled &&
                      isPreviewVisible &&
                      previewNotifications[previewIndex] && (
                        <div
                          className={`absolute ${previewPositionClasses[tickerSettings.position] || "bottom-4 left-4"} transition-all duration-300 ease-out ${getPreviewAnimationClasses()}`}
                          style={{ maxWidth: "200px" }}
                        >
                          <div className="bg-white rounded-lg shadow-xl border border-gray-100 p-3 text-xs">
                            <div className="flex items-start gap-2">
                              <div className="w-8 h-8 bg-linear-to-br from-zh-primary to-purple-600 rounded flex items-center justify-center shrink-0">
                                <ShoppingBag className="w-4 h-4 text-white" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-gray-600 leading-tight">
                                  Someone in{" "}
                                  <span className="font-semibold text-gray-800">
                                    {
                                      previewNotifications[previewIndex]
                                        .location
                                    }
                                  </span>{" "}
                                  just purchased
                                </p>
                                <p className="font-bold text-zh-primary truncate mt-0.5">
                                  {
                                    previewNotifications[previewIndex]
                                      .product_name
                                  }
                                </p>
                              </div>
                            </div>
                            {/* Mini progress bar */}
                            <div className="h-0.5 bg-gray-100 mt-2 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-linear-to-r from-zh-primary to-purple-600 transition-all ease-linear"
                                style={{
                                  width: isPreviewAnimating ? "0%" : "100%",
                                  transitionDuration: isPreviewAnimating
                                    ? `${(tickerSettings.display_duration_seconds || 4) * 1000}ms`
                                    : "0ms",
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      )}

                    {/* Disabled overlay */}
                    {!tickerSettings.enabled && (
                      <div className="absolute inset-0 bg-gray-900/50 flex items-center justify-center">
                        <div className="bg-white rounded-lg p-3 text-center">
                          <EyeOff className="w-6 h-6 text-gray-400 mx-auto mb-1" />
                          <p className="text-xs text-gray-500">
                            Ticker Disabled
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Current Settings Quick View */}
              <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                <div className="bg-gray-50 rounded-lg p-2 flex items-center gap-2">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <span className="text-gray-600">
                    {tickerSettings.display_duration_seconds}s display /{" "}
                    {tickerSettings.interval_seconds}s interval
                  </span>
                </div>
                <div className="bg-gray-50 rounded-lg p-2 flex items-center gap-2">
                  <Sparkles className="w-3 h-3 text-gray-400" />
                  <span className="text-gray-600 capitalize">
                    {tickerSettings.animation_style} animation
                  </span>
                </div>
              </div>
            </div>

            {/* Add Single Notification */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="font-heading font-bold text-lg mb-4">
                Add Notification
              </h3>
              <div className="space-y-3">
                <div>
                  <Label className="text-sm text-gray-600">Location</Label>
                  <div className="relative mt-1">
                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      value={newLocation}
                      onChange={(e) => setNewLocation(e.target.value)}
                      placeholder="e.g. London"
                      className="pl-9"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">
                    Product or Bundle
                  </Label>
                  <div className="relative mt-1" ref={productDropdownRef}>
                    <button
                      type="button"
                      onClick={() =>
                        setIsProductDropdownOpen(!isProductDropdownOpen)
                      }
                      className="w-full flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-lg bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-zh-primary/20 focus:border-zh-primary transition-colors text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {newProductName ? (
                          <>
                            <ShoppingBag className="w-4 h-4 text-gray-400 shrink-0" />
                            <span className="truncate text-gray-900">
                              {newProductName}
                            </span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-4 h-4 text-gray-400 shrink-0" />
                            <span className="text-gray-400">
                              Select product or bundle...
                            </span>
                          </>
                        )}
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform ${isProductDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {/* Dropdown menu */}
                    {isProductDropdownOpen && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-auto">
                        {/* Products section */}
                        {products.length > 0 && (
                          <>
                            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
                              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                                <ShoppingBag className="w-3 h-3" />
                                Products
                              </span>
                            </div>
                            {products.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setNewProductName(p.name);
                                  setIsProductDropdownOpen(false);
                                }}
                                className="w-full px-3 py-2.5 text-left hover:bg-gray-50 flex items-center gap-2 transition-colors"
                              >
                                <ShoppingBag className="w-4 h-4 text-zh-primary" />
                                <span className="text-gray-700">{p.name}</span>
                              </button>
                            ))}
                          </>
                        )}

                        {/* Bundles section */}
                        {bundles.length > 0 && (
                          <>
                            <div className="px-3 py-2 bg-gray-50 border-b border-t border-gray-100">
                              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                                <Boxes className="w-3 h-3" />
                                Bundles
                              </span>
                            </div>
                            {bundles.map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  setNewProductName(b.name);
                                  setIsProductDropdownOpen(false);
                                }}
                                className="w-full px-3 py-2.5 text-left hover:bg-gray-50 flex items-center gap-2 transition-colors"
                              >
                                <Boxes className="w-4 h-4 text-purple-600" />
                                <span className="text-gray-700">{b.name}</span>
                              </button>
                            ))}
                          </>
                        )}

                        {/* Empty state */}
                        {products.length === 0 && bundles.length === 0 && (
                          <div className="px-3 py-4 text-center text-gray-400 text-sm">
                            No products or bundles available
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <Button
                  onClick={handleAddEntry}
                  disabled={
                    addingEntry || !newLocation.trim() || !newProductName.trim()
                  }
                  className="w-full bg-zh-primary hover:bg-purple-600"
                >
                  {addingEntry ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4 mr-2" />
                  )}
                  Add Notification
                </Button>
              </div>
            </div>

            {/* Bulk Add */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Copy className="w-5 h-5 text-purple-600" />
                <h3 className="font-heading font-bold text-lg">
                  Bulk Add Notifications
                </h3>
              </div>
              <p className="text-sm text-gray-500 mb-4">
                Quickly create multiple notifications with random locations
              </p>
              <div className="space-y-3">
                <div>
                  <Label className="text-sm text-gray-600">
                    Product or Bundle
                  </Label>
                  <div className="relative mt-1" ref={bulkDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setIsBulkDropdownOpen(!isBulkDropdownOpen)}
                      className="w-full flex items-center justify-between px-3 py-2.5 border border-gray-200 rounded-lg bg-white hover:border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600 transition-colors text-left"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {bulkProductName ? (
                          <>
                            <ShoppingBag className="w-4 h-4 text-gray-400 shrink-0" />
                            <span className="truncate text-gray-900">
                              {bulkProductName}
                            </span>
                          </>
                        ) : (
                          <>
                            <ShoppingBag className="w-4 h-4 text-gray-400 shrink-0" />
                            <span className="text-gray-400">
                              Select product or bundle...
                            </span>
                          </>
                        )}
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform ${isBulkDropdownOpen ? "rotate-180" : ""}`}
                      />
                    </button>

                    {/* Dropdown menu */}
                    {isBulkDropdownOpen && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-auto">
                        {/* Products section */}
                        {products.length > 0 && (
                          <>
                            <div className="px-3 py-2 bg-gray-50 border-b border-gray-100">
                              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                                <ShoppingBag className="w-3 h-3" />
                                Products
                              </span>
                            </div>
                            {products.map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                  setBulkProductName(p.name);
                                  setIsBulkDropdownOpen(false);
                                }}
                                className="w-full px-3 py-2.5 text-left hover:bg-gray-50 flex items-center gap-2 transition-colors"
                              >
                                <ShoppingBag className="w-4 h-4 text-zh-primary" />
                                <span className="text-gray-700">{p.name}</span>
                              </button>
                            ))}
                          </>
                        )}

                        {/* Bundles section */}
                        {bundles.length > 0 && (
                          <>
                            <div className="px-3 py-2 bg-gray-50 border-b border-t border-gray-100">
                              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1.5">
                                <Boxes className="w-3 h-3" />
                                Bundles
                              </span>
                            </div>
                            {bundles.map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  setBulkProductName(b.name);
                                  setIsBulkDropdownOpen(false);
                                }}
                                className="w-full px-3 py-2.5 text-left hover:bg-gray-50 flex items-center gap-2 transition-colors"
                              >
                                <Boxes className="w-4 h-4 text-purple-600" />
                                <span className="text-gray-700">{b.name}</span>
                              </button>
                            ))}
                          </>
                        )}

                        {/* Empty state */}
                        {products.length === 0 && bundles.length === 0 && (
                          <div className="px-3 py-4 text-center text-gray-400 text-sm">
                            No products or bundles available
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <Label className="text-sm text-gray-600">
                    Number of Notifications
                  </Label>
                  <div className="flex items-center gap-3 mt-1">
                    <input
                      type="range"
                      min="1"
                      max="20"
                      value={bulkCount}
                      onChange={(e) => setBulkCount(parseInt(e.target.value))}
                      className="flex-1"
                    />
                    <span className="text-sm font-mono bg-gray-100 px-3 py-1 rounded">
                      {bulkCount}
                    </span>
                  </div>
                </div>
                <Button
                  onClick={handleBulkAdd}
                  disabled={addingBulk || !bulkProductName.trim()}
                  variant="outline"
                  className="w-full"
                >
                  {addingBulk ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <Copy className="w-4 h-4 mr-2" />
                  )}
                  Generate {bulkCount} Notifications
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Existing Entries */}
        <div className="bg-white rounded-xl p-6 shadow-sm mt-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-bold text-lg">
              Fake Notifications ({tickerEntries.length})
            </h3>
            {tickerEntries.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleDeleteAll}
                className="text-red-500 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                Delete All
              </Button>
            )}
          </div>

          {tickerLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 text-zh-primary animate-spin" />
            </div>
          ) : tickerEntries.length > 0 ? (
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {tickerEntries.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between p-3 rounded-lg border transition-opacity ${
                    entry.is_active
                      ? "bg-white border-gray-200"
                      : "bg-gray-50 border-gray-100 opacity-60"
                  }`}
                >
                  <div className="flex-1 min-w-0 mr-3">
                    <p className="text-sm text-gray-800 truncate">
                      <span className="font-medium">{entry.location}</span>
                      <span className="text-gray-400 mx-1">→</span>
                      <span className="text-zh-primary font-semibold">
                        {entry.product_name}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        handleToggleEntry(entry.id, !entry.is_active)
                      }
                      className={`p-1.5 rounded transition-colors ${
                        entry.is_active
                          ? "text-green-600 hover:bg-green-50"
                          : "text-gray-400 hover:bg-gray-100"
                      }`}
                      title={entry.is_active ? "Disable" : "Enable"}
                    >
                      {entry.is_active ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => handleDeleteEntry(entry.id)}
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-gray-500">
              <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No fake notifications yet</p>
              <p className="text-xs text-gray-400 mt-1">
                Add some notifications above to boost social proof!
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
