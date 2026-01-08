"use client";

import { useState, useEffect, useMemo } from "react";
import { useClerk } from "@clerk/nextjs";
import {
  Bell,
  Shield,
  Loader2,
  Check,
  ExternalLink,
  Globe,
  Search,
  ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  useDateTime,
  COMMON_TIMEZONES,
  getAllTimezones,
} from "@/hooks/useDateTime";

interface EmailPreferences {
  orderUpdates: boolean;
  promotionalEmails: boolean;
  newsletter: boolean;
  productReleases: boolean;
}

const DATE_FORMATS = [
  { value: "short", label: "Short", example: "1/5/26" },
  { value: "medium", label: "Medium", example: "Jan 5, 2026" },
  { value: "long", label: "Long", example: "January 5, 2026" },
] as const;

const TIME_FORMATS = [
  { value: "12h", label: "12-hour", example: "2:30 PM" },
  { value: "24h", label: "24-hour", example: "14:30" },
] as const;

export function SettingsTab() {
  const { openUserProfile } = useClerk();
  const {
    preferences: regionalPrefs,
    updatePreferences,
    formatDateTime,
  } = useDateTime();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState<EmailPreferences>({
    orderUpdates: true,
    promotionalEmails: true,
    newsletter: true,
    productReleases: true,
  });
  const [has2FA, setHas2FA] = useState(false);

  // Timezone search
  const [timezoneSearch, setTimezoneSearch] = useState("");
  const [showTimezoneDropdown, setShowTimezoneDropdown] = useState(false);
  const allTimezones = useMemo(() => getAllTimezones(), []);

  const filteredTimezones = useMemo(() => {
    if (!timezoneSearch) return COMMON_TIMEZONES;
    const search = timezoneSearch.toLowerCase();
    return allTimezones.filter(
      (tz) =>
        tz.value.toLowerCase().includes(search) ||
        tz.label.toLowerCase().includes(search)
    );
  }, [timezoneSearch, allTimezones]);

  // Fetch current preferences
  useEffect(() => {
    async function fetchPreferences() {
      try {
        const res = await fetch("/api/user/preferences");
        if (res.ok) {
          const data = await res.json();
          if (data.preferences) {
            setPreferences(data.preferences);
          }
          setHas2FA(data.has2FA || false);
        }
      } catch (error) {
        console.error("Failed to fetch preferences:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchPreferences();
  }, []);

  const handleToggle = async (key: keyof EmailPreferences) => {
    const newPreferences = {
      ...preferences,
      [key]: !preferences[key],
    };
    setPreferences(newPreferences);

    setSaving(true);
    try {
      const res = await fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newPreferences),
      });
      if (res.ok) {
        toast.success("Preferences saved");
      } else {
        toast.error("Failed to save preferences");
        setPreferences(preferences);
      }
    } catch {
      toast.error("Failed to save preferences");
      setPreferences(preferences);
    } finally {
      setSaving(false);
    }
  };

  const handleTimezoneSelect = async (timezone: string) => {
    setShowTimezoneDropdown(false);
    setTimezoneSearch("");
    await updatePreferences({ timezone });
    toast.success("Timezone updated");
  };

  const handleDateFormatChange = async (
    dateFormat: "short" | "medium" | "long"
  ) => {
    await updatePreferences({ dateFormat });
    toast.success("Date format updated");
  };

  const handleTimeFormatChange = async (timeFormat: "12h" | "24h") => {
    await updatePreferences({ timeFormat });
    toast.success("Time format updated");
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-12 border-gray-300 border">
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-zh-primary animate-spin mb-4" />
          <p className="text-gray-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  const currentTimezone =
    COMMON_TIMEZONES.find((tz) => tz.value === regionalPrefs.timezone)?.label ||
    regionalPrefs.timezone.replace(/_/g, " ");

  return (
    <div className="space-y-6">
      {/* Regional Preferences */}
      <div className="bg-white rounded-xl p-6 border-gray-300 border">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-blue-600/10 rounded-lg flex items-center justify-center">
            <Globe className="w-5 h-5 text-blue-600" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-xl">
              Regional Preferences
            </h2>
            <p className="text-sm text-gray-500">
              Set your timezone and how dates are displayed
            </p>
          </div>
        </div>

        {/* Live Preview */}
        <div className="mb-6 p-4 bg-linear-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-100">
          <p className="text-sm text-gray-600 mb-1">
            Current date/time preview:
          </p>
          <p className="text-lg font-semibold text-gray-900">
            {formatDateTime(new Date())}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Timezone: {currentTimezone}
          </p>
        </div>

        <div className="space-y-4">
          {/* Timezone Selector */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex flex-col gap-2">
              <p className="font-medium text-zh-headline">Timezone</p>
              <p className="text-sm text-gray-500">
                Select your local timezone for accurate date/time display
              </p>
              <div className="relative mt-2">
                <div
                  className="flex items-center gap-2 p-3 bg-white border border-gray-200 rounded-lg cursor-pointer hover:border-gray-300 transition-colors"
                  onClick={() => setShowTimezoneDropdown(!showTimezoneDropdown)}
                >
                  <Globe className="w-4 h-4 text-gray-400" />
                  <span className="flex-1">{currentTimezone}</span>
                  <ChevronDown className="w-4 h-4 text-gray-400" />
                </div>

                {showTimezoneDropdown && (
                  <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-80 overflow-hidden">
                    <div className="p-2 border-b sticky top-0 bg-white">
                      <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          value={timezoneSearch}
                          onChange={(e) => setTimezoneSearch(e.target.value)}
                          placeholder="Search timezones..."
                          className="pl-9"
                          autoFocus
                        />
                      </div>
                    </div>
                    <div className="overflow-y-auto max-h-60">
                      {filteredTimezones.length === 0 ? (
                        <p className="p-4 text-sm text-gray-500 text-center">
                          No timezones found
                        </p>
                      ) : (
                        filteredTimezones.map((tz) => (
                          <button
                            key={tz.value}
                            onClick={() => handleTimezoneSelect(tz.value)}
                            className={`w-full text-left px-4 py-2.5 hover:bg-gray-50 transition-colors flex items-center justify-between ${
                              regionalPrefs.timezone === tz.value
                                ? "bg-blue-50 text-blue-600"
                                : ""
                            }`}
                          >
                            <span>{tz.label}</span>
                            {regionalPrefs.timezone === tz.value && (
                              <Check className="w-4 h-4" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Date Format */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="font-medium text-zh-headline mb-1">Date Format</p>
            <p className="text-sm text-gray-500 mb-3">
              Choose how dates appear across the site
            </p>
            <div className="flex flex-wrap gap-2">
              {DATE_FORMATS.map((format) => (
                <button
                  key={format.value}
                  onClick={() => handleDateFormatChange(format.value)}
                  className={`px-4 py-2 rounded-lg border transition-all ${
                    regionalPrefs.dateFormat === format.value
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <span className="font-medium">{format.label}</span>
                  <span
                    className={`text-xs ml-2 ${
                      regionalPrefs.dateFormat === format.value
                        ? "text-blue-100"
                        : "text-gray-400"
                    }`}
                  >
                    {format.example}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Time Format */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="font-medium text-zh-headline mb-1">Time Format</p>
            <p className="text-sm text-gray-500 mb-3">
              Choose 12-hour or 24-hour time display
            </p>
            <div className="flex gap-2">
              {TIME_FORMATS.map((format) => (
                <button
                  key={format.value}
                  onClick={() => handleTimeFormatChange(format.value)}
                  className={`px-4 py-2 rounded-lg border transition-all ${
                    regionalPrefs.timeFormat === format.value
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <span className="font-medium">{format.label}</span>
                  <span
                    className={`text-xs ml-2 ${
                      regionalPrefs.timeFormat === format.value
                        ? "text-blue-100"
                        : "text-gray-400"
                    }`}
                  >
                    {format.example}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Email Notifications */}
      <div className="bg-white rounded-xl p-6 border-gray-300 border">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-zh-primary/10 rounded-lg flex items-center justify-center">
            <Bell className="w-5 h-5 text-zh-primary" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-xl">
              Email Notifications
            </h2>
            <p className="text-sm text-gray-500">
              Manage what emails you receive from us
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-zh-headline">Order Updates</p>
              <p className="text-sm text-gray-500">
                Get notified about order confirmations and shipping updates
              </p>
            </div>
            <Switch
              checked={preferences.orderUpdates}
              onCheckedChange={() => handleToggle("orderUpdates")}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-zh-headline">Promotional Emails</p>
              <p className="text-sm text-gray-500">
                Receive exclusive offers and discount codes
              </p>
            </div>
            <Switch
              checked={preferences.promotionalEmails}
              onCheckedChange={() => handleToggle("promotionalEmails")}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-zh-headline">Newsletter</p>
              <p className="text-sm text-gray-500">
                Weekly tips, resources, and industry insights
              </p>
            </div>
            <Switch
              checked={preferences.newsletter}
              onCheckedChange={() => handleToggle("newsletter")}
              disabled={saving}
            />
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <p className="font-medium text-zh-headline">Product Releases</p>
              <p className="text-sm text-gray-500">
                Be the first to know about new product launches
              </p>
            </div>
            <Switch
              checked={preferences.productReleases}
              onCheckedChange={() => handleToggle("productReleases")}
              disabled={saving}
            />
          </div>
        </div>
      </div>

      {/* Security / 2FA */}
      <div className="bg-white rounded-xl p-6 border-gray-300 border">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-purple-600/10 rounded-lg flex items-center justify-center">
            <Shield className="w-5 h-5 text-purple-600" />
          </div>
          <div>
            <h2 className="font-heading font-bold text-xl">Security</h2>
            <p className="text-sm text-gray-500">
              Protect your account with additional security
            </p>
          </div>
        </div>

        <div className="p-4 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-medium text-zh-headline">
                  Two-Factor Authentication (Coming soon!)
                </p>
                {has2FA ? (
                  <Badge className="bg-green-100 text-green-700 border-0 text-xs flex items-center gap-1">
                    <Check className="w-3 h-3" />
                    Enabled
                  </Badge>
                ) : (
                  <Badge className="bg-gray-100 text-gray-600 border-0 text-xs">
                    Not Enabled
                  </Badge>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Add an extra layer of security to your account using
                authenticator apps
              </p>
            </div>
            <Button
              disabled
              variant="outline"
              onClick={() => openUserProfile()}
              className="flex items-center gap-2"
            >
              {has2FA ? "Manage" : "Enable"}
              <ExternalLink className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <p className="text-xs text-gray-500 mt-4">
          Two-factor authentication is managed through your Clerk account
          settings. Click the button above to configure 2FA and other security
          options.
        </p>
      </div>
    </div>
  );
}
