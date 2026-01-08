"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, AlertCircle, Trash2, RefreshCw, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { AdminHeader } from "@/components/admin/AdminHeader";

export default function AdminSettings() {
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [clearingCache, setClearingCache] = useState(false);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [devModeEnabled, setDevModeEnabled] = useState(false);
  const [lastCacheCleared, setLastCacheCleared] = useState<string | null>(null);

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

        // Load dev mode setting from localStorage
        const savedDevMode = localStorage.getItem("cache_dev_mode");
        if (savedDevMode === "true") {
          setDevModeEnabled(true);
        }

        // Load last cache cleared time
        const savedLastCleared = localStorage.getItem("last_cache_cleared");
        if (savedLastCleared) {
          setLastCacheCleared(savedLastCleared);
        }
      } catch (error) {
        console.error("Error:", error);
        setIsAdmin(false);
      }

      setLoading(false);
    }

    checkAdmin();
  }, []);

  const handleClearCache = async () => {
    setClearingCache(true);
    setCacheCleared(false);

    try {
      const res = await fetch("/api/admin/cache/clear", {
        method: "POST",
      });

      if (res.ok) {
        setCacheCleared(true);
        const now = new Date().toLocaleString();
        setLastCacheCleared(now);
        localStorage.setItem("last_cache_cleared", now);
        toast.success("Cache cleared successfully!");

        // Reset success message after 3 seconds
        setTimeout(() => setCacheCleared(false), 3000);
      } else {
        toast.error("Failed to clear cache");
      }
    } catch (error) {
      console.error("Error clearing cache:", error);
      toast.error("Failed to clear cache");
    } finally {
      setClearingCache(false);
    }
  };

  const handleDevModeToggle = (enabled: boolean) => {
    setDevModeEnabled(enabled);
    localStorage.setItem("cache_dev_mode", enabled.toString());

    // Set a cookie that can be read by middleware/server
    document.cookie = `cache_disabled=${enabled}; path=/; max-age=31536000`;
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
      <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center">
        <div className="bg-white rounded-2xl p-8 max-w-md text-center shadow-sm border border-gray-100">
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
      {/* Sidebar */}
      <AdminSidebar />

      {/* Main Content */}
      <main className="admin-main-content p-8">
        <AdminHeader title="Settings" subtitle="Admin and system settings" />

        <div className="space-y-6">
          {/* Cache Management */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-linear-to-br from-zh-primary/10 to-purple-600/10 rounded-lg flex items-center justify-center">
                <RefreshCw className="w-5 h-5 text-zh-primary" />
              </div>
              <div>
                <h2 className="font-heading font-bold text-xl">
                  Cache Management
                </h2>
                <p className="text-gray-500 text-sm">
                  Control website caching behavior
                </p>
              </div>
            </div>

            <div className="space-y-6">
              {/* Clear Cache */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">Clear Cache</h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Clear all cached pages and data. Use after making changes
                      that aren&apos;t appearing.
                    </p>
                    {lastCacheCleared && (
                      <p className="text-xs text-gray-400 mt-2">
                        Last cleared: {lastCacheCleared}
                      </p>
                    )}
                  </div>
                  <Button
                    onClick={handleClearCache}
                    disabled={clearingCache}
                    className={`min-w-[140px] ${
                      cacheCleared
                        ? "bg-green-500 hover:bg-green-600"
                        : "bg-zh-primary hover:bg-purple-600"
                    }`}
                  >
                    {clearingCache ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Clearing...
                      </>
                    ) : cacheCleared ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Cleared!
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Clear Cache
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Dev Mode Toggle */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">
                      Development Mode
                    </h3>
                    <p className="text-sm text-gray-500 mt-1">
                      Disable caching during development. Pages will always
                      fetch fresh data.
                    </p>
                    <p className="text-xs text-amber-600 mt-2">
                      ⚠️ Only enable this during active development. Disable in
                      production for better performance.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <Label
                      htmlFor="dev-mode"
                      className={`text-sm font-medium ${
                        devModeEnabled ? "text-amber-600" : "text-gray-500"
                      }`}
                    >
                      {devModeEnabled ? "Enabled" : "Disabled"}
                    </Label>
                    <Switch
                      id="dev-mode"
                      checked={devModeEnabled}
                      onCheckedChange={handleDevModeToggle}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
