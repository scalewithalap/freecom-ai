/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, Cookie, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";

const CONSENT_KEY = "cookie-consent";

type ConsentType = "all" | "essential" | null;

interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
}

export function CookieConsent() {
  const [visible, setVisible] = useState(false);
  const [showPreferences, setShowPreferences] = useState(false);
  const [preferences, setPreferences] = useState<CookiePreferences>({
    essential: true, // Always required
    analytics: false,
    marketing: false,
  });

  useEffect(() => {
    // Check if consent already given
    const consent = localStorage.getItem(CONSENT_KEY);
    if (!consent) {
      // Show banner after a short delay
      const timer = setTimeout(() => setVisible(true), 1000);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAcceptAll = () => {
    const fullConsent: CookiePreferences = {
      essential: true,
      analytics: true,
      marketing: true,
    };
    saveConsent(fullConsent);
  };

  const handleAcceptEssential = () => {
    const essentialOnly: CookiePreferences = {
      essential: true,
      analytics: false,
      marketing: false,
    };
    saveConsent(essentialOnly);
  };

  const handleSavePreferences = () => {
    saveConsent(preferences);
  };

  const saveConsent = (prefs: CookiePreferences) => {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(prefs));
    localStorage.setItem("consent-date", new Date().toISOString());
    setVisible(false);

    // Dispatch event for analytics to listen to
    window.dispatchEvent(new CustomEvent("cookie-consent", { detail: prefs }));
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-60 md:bottom-4 md:left-4 md:right-auto md:max-w-md">
      <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl border border-gray-200 overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cookie className="w-5 h-5 text-[#CB0000]" />
            <h3 className="font-semibold text-[#070707]">Cookie Preferences</h3>
          </div>
          <button
            onClick={handleAcceptEssential}
            className="p-1 hover:bg-gray-100 rounded-full"
            aria-label="Close"
          >
            <X className="w-4 h-4 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          {!showPreferences ? (
            <>
              <p className="text-sm text-gray-600 mb-4">
                We use cookies to enhance your browsing experience, analyze site
                traffic, and personalize content. By clicking &quot;Accept
                All&quot;, you consent to our use of cookies.
              </p>

              <div className="flex flex-col sm:flex-row gap-2">
                <Button
                  onClick={handleAcceptAll}
                  className="flex-1 bg-[#CB0000] hover:bg-[#A50000]"
                >
                  Accept All
                </Button>
                <Button
                  onClick={handleAcceptEssential}
                  variant="outline"
                  className="flex-1"
                >
                  Essential Only
                </Button>
                <Button
                  onClick={() => setShowPreferences(true)}
                  variant="ghost"
                  size="icon"
                  className="shrink-0"
                >
                  <Settings className="w-4 h-4" />
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-3 mb-4">
                {/* Essential - Always On */}
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-sm text-[#070707]">
                      Essential Cookies
                    </p>
                    <p className="text-xs text-gray-500">
                      Required for the site to function
                    </p>
                  </div>
                  <span className="text-xs text-green-600 font-medium">
                    Always On
                  </span>
                </div>

                {/* Analytics */}
                <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer">
                  <div>
                    <p className="font-medium text-sm text-[#070707]">
                      Analytics Cookies
                    </p>
                    <p className="text-xs text-gray-500">
                      Help us improve our website
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.analytics}
                    onChange={(e) =>
                      setPreferences((p) => ({
                        ...p,
                        analytics: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#CB0000]"
                  />
                </label>

                {/* Marketing */}
                <label className="flex items-center justify-between p-3 bg-gray-50 rounded-lg cursor-pointer">
                  <div>
                    <p className="font-medium text-sm text-[#070707]">
                      Marketing Cookies
                    </p>
                    <p className="text-xs text-gray-500">
                      Personalized ads and offers
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={preferences.marketing}
                    onChange={(e) =>
                      setPreferences((p) => ({
                        ...p,
                        marketing: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-[#CB0000]"
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => setShowPreferences(false)}
                  variant="outline"
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleSavePreferences}
                  className="flex-1 bg-[#CB0000] hover:bg-[#A50000]"
                >
                  Save Preferences
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 pb-4">
          <Link
            href="/privacy"
            className="text-xs text-gray-500 hover:text-[#CB0000] underline"
          >
            Privacy Policy
          </Link>
        </div>
      </div>
    </div>
  );
}

// Hook to check consent status
export function useCookieConsent() {
  const [consent, setConsent] = useState<CookiePreferences | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(CONSENT_KEY);
    if (stored) {
      setConsent(JSON.parse(stored));
    }

    const handleConsent = (e: CustomEvent<CookiePreferences>) => {
      setConsent(e.detail);
    };

    window.addEventListener("cookie-consent", handleConsent as EventListener);
    return () =>
      window.removeEventListener(
        "cookie-consent",
        handleConsent as EventListener
      );
  }, []);

  return consent;
}
