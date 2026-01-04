"use client";

import { useState, useEffect } from "react";
import { useClerk } from "@clerk/nextjs";
import { Bell, Shield, Loader2, Check, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface EmailPreferences {
  orderUpdates: boolean;
  promotionalEmails: boolean;
  newsletter: boolean;
  productReleases: boolean;
}

export function SettingsTab() {
  const { openUserProfile } = useClerk();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [preferences, setPreferences] = useState<EmailPreferences>({
    orderUpdates: true,
    promotionalEmails: true,
    newsletter: true,
    productReleases: true,
  });
  const [has2FA, setHas2FA] = useState(false);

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
        // Revert on error
        setPreferences(preferences);
      }
    } catch {
      toast.error("Failed to save preferences");
      setPreferences(preferences);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl p-12 border-gray-300 border">
        <div className="flex flex-col items-center justify-center">
          <Loader2 className="w-12 h-12 text-[#CB0000] animate-spin mb-4" />
          <p className="text-gray-500">Loading settings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Email Notifications */}
      <div className="bg-white rounded-xl p-6 border-gray-300 border">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 bg-[#CB0000]/10 rounded-lg flex items-center justify-center">
            <Bell className="w-5 h-5 text-[#CB0000]" />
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
              <p className="font-medium text-[#070707]">Order Updates</p>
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
              <p className="font-medium text-[#070707]">Promotional Emails</p>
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
              <p className="font-medium text-[#070707]">Newsletter</p>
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
              <p className="font-medium text-[#070707]">Product Releases</p>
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
                <p className="font-medium text-[#070707]">
                  Two-Factor Authentication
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
