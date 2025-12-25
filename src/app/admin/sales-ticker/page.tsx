"use client";

import { useEffect, useState } from "react";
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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { toast } from "sonner";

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
  "London",
  "Sydney",
  "Toronto",
  "Los Angeles",
  "Chicago",
  "Miami",
  "Berlin",
  "Paris",
  "Tokyo",
  "Singapore",
  "Dubai",
  "Amsterdam",
  "Austin",
  "Seattle",
  "San Francisco",
  "Boston",
  "Denver",
  "Atlanta",
  "Vancouver",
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

  // Products list for dropdown
  const [products, setProducts] = useState<{ id: string; name: string }[]>([]);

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
        await fetchProducts();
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin" />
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
            <Button className="bg-[#CB0000] hover:bg-[#6900FF] text-white">
              Return to Homepage
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <AdminSidebar />

      <main className="ml-64 p-8">
        <div className="mb-8">
          <h1 className="font-heading text-3xl font-bold text-[#070707]">
            Live Sales Ticker
          </h1>
          <p className="text-gray-600">
            Manage social proof notifications to boost conversions
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Settings */}
          <div className="lg:col-span-2 space-y-6">
            {/* Master Controls */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-linear-to-br from-[#CB0000]/10 to-[#6900FF]/10 rounded-lg flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5 text-[#CB0000]" />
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
                <Clock className="w-5 h-5 text-[#6900FF]" />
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
                <Sparkles className="w-5 h-5 text-[#6900FF]" />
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
                            ? "border-[#CB0000] bg-[#CB0000]/5 text-[#CB0000]"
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
                            ? "border-[#6900FF] bg-[#6900FF]/5 text-[#6900FF]"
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
                <Settings className="w-5 h-5 text-[#6900FF]" />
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
                  className="w-full bg-[#CB0000] hover:bg-[#6900FF]"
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

          {/* Right Column - Notifications */}
          <div className="space-y-6">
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
                  <Label className="text-sm text-gray-600">Product Name</Label>
                  <div className="relative mt-1">
                    <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      value={newProductName}
                      onChange={(e) => setNewProductName(e.target.value)}
                      placeholder="e.g. The MVP Playbook"
                      className="pl-9"
                      list="products-list"
                    />
                    <datalist id="products-list">
                      {products.map((p) => (
                        <option key={p.id} value={p.name} />
                      ))}
                    </datalist>
                  </div>
                </div>
                <Button
                  onClick={handleAddEntry}
                  disabled={
                    addingEntry || !newLocation.trim() || !newProductName.trim()
                  }
                  className="w-full bg-[#CB0000] hover:bg-[#6900FF]"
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
                <Copy className="w-5 h-5 text-[#6900FF]" />
                <h3 className="font-heading font-bold text-lg">
                  Bulk Add Notifications
                </h3>
              </div>
              <p className="text-sm text-gray-500 mb-4">
                Quickly create multiple notifications with random locations
              </p>
              <div className="space-y-3">
                <div>
                  <Label className="text-sm text-gray-600">Product Name</Label>
                  <div className="relative mt-1">
                    <ShoppingBag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                      value={bulkProductName}
                      onChange={(e) => setBulkProductName(e.target.value)}
                      placeholder="Select or type product name"
                      className="pl-9"
                      list="products-list-bulk"
                    />
                    <datalist id="products-list-bulk">
                      {products.map((p) => (
                        <option key={p.id} value={p.name} />
                      ))}
                    </datalist>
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

            {/* Existing Entries */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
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
                  <Loader2 className="w-6 h-6 text-[#CB0000] animate-spin" />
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
                          <span className="text-[#CB0000] font-semibold">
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
                    Add some above to boost social proof!
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
