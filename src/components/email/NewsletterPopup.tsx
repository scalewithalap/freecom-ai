"use client";

import { useState, useEffect, useCallback } from "react";
import { X, Mail, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useUser } from "@clerk/nextjs";

// 6 hours in milliseconds
const POPUP_COOLDOWN_MS = 6 * 60 * 60 * 1000;

interface PopupState {
  dismissed: boolean;
  dismissedAt: number | null;
  subscribed: boolean;
  hasOrdered: boolean;
}

interface PopupSettings {
  enabled: boolean;
  delay_seconds: number;
  title: string;
  description: string;
  button_text: string;
  success_title: string;
  success_message: string;
  footer_text: string;
}

interface NewsletterPopupProps {
  delay?: number; // Delay in ms before showing (default: 10000 = 10s)
}

export function NewsletterPopup({ delay = 10000 }: NewsletterPopupProps) {
  const { user, isLoaded } = useUser();
  const [isOpen, setIsOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [error, setError] = useState("");
  const [hasCheckedStatus, setHasCheckedStatus] = useState(false);
  const [settings, setSettings] = useState<PopupSettings | null>(null);

  // Fetch popup settings from API
  useEffect(() => {
    async function fetchSettings() {
      try {
        const res = await fetch("/api/popups/settings");
        if (res.ok) {
          const data = await res.json();
          setSettings(data);
        }
      } catch {
        // Use defaults if fetch fails
        setSettings({
          enabled: true,
          delay_seconds: 10,
          title: "Get 10% Off Your First Order",
          description:
            "Join our newsletter and get exclusive tips, early access to new products, and a special discount on your first purchase.",
          button_text: "Get My 10% Off",
          success_title: "You're In! 🎉",
          success_message:
            "Thanks for subscribing! Check your inbox for your welcome email and exclusive discount code.",
          footer_text: "No spam, ever. Unsubscribe anytime.",
        });
      }
    }
    fetchSettings();
  }, []);

  // Get popup state from localStorage
  const getPopupState = useCallback((): PopupState => {
    if (typeof window === "undefined") {
      return {
        dismissed: false,
        dismissedAt: null,
        subscribed: false,
        hasOrdered: false,
      };
    }
    const state = localStorage.getItem("newsletter_popup_v2");
    if (!state) {
      return {
        dismissed: false,
        dismissedAt: null,
        subscribed: false,
        hasOrdered: false,
      };
    }
    try {
      return JSON.parse(state);
    } catch {
      return {
        dismissed: false,
        dismissedAt: null,
        subscribed: false,
        hasOrdered: false,
      };
    }
  }, []);

  // Save popup state to localStorage
  const setPopupState = useCallback(
    (updates: Partial<PopupState>) => {
      const current = getPopupState();
      const newState = { ...current, ...updates };
      localStorage.setItem("newsletter_popup_v2", JSON.stringify(newState));
    },
    [getPopupState]
  );

  // Check if cooldown period has passed (6 hours)
  const isCooldownActive = useCallback((): boolean => {
    const state = getPopupState();
    if (!state.dismissed || !state.dismissedAt) return false;
    const elapsed = Date.now() - state.dismissedAt;
    return elapsed < POPUP_COOLDOWN_MS;
  }, [getPopupState]);

  // Check if user has placed an order (for logged-in users)
  useEffect(() => {
    async function checkOrderStatus() {
      if (!isLoaded) return;

      // If user is logged in, check if they have any orders
      if (user) {
        try {
          const res = await fetch("/api/orders");
          if (res.ok) {
            const data = await res.json();
            if (data.orders && data.orders.length > 0) {
              // User has orders, never show popup
              setPopupState({ hasOrdered: true });
              setHasCheckedStatus(true);
              return;
            }
          }
        } catch {
          // Ignore errors, just proceed
        }
      }

      setHasCheckedStatus(true);
    }

    checkOrderStatus();
  }, [user, isLoaded, setPopupState]);

  // Show popup after delay (only if conditions are met)
  useEffect(() => {
    if (!hasCheckedStatus) return; // Wait for order check
    if (!settings) return; // Wait for settings to load
    if (!settings.enabled) return; // Popup is disabled by admin

    const state = getPopupState();

    // Never show if:
    // 1. User has subscribed
    // 2. User has ordered
    // 3. Cooldown is still active
    if (state.subscribed || state.hasOrdered || isCooldownActive()) {
      return;
    }

    // Use configured delay from admin, or fallback to prop
    const popupDelay = settings.delay_seconds
      ? settings.delay_seconds * 1000
      : delay;

    // Show popup after delay for first-time visitors
    const timer = setTimeout(() => {
      // Double check state hasn't changed
      const currentState = getPopupState();
      if (
        !currentState.subscribed &&
        !currentState.hasOrdered &&
        !isCooldownActive()
      ) {
        setIsOpen(true);
      }
    }, popupDelay);

    return () => clearTimeout(timer);
  }, [delay, getPopupState, isCooldownActive, hasCheckedStatus, settings]);

  const handleClose = () => {
    setIsOpen(false);
    // Set dismissed with timestamp for 6-hour cooldown
    setPopupState({
      dismissed: true,
      dismissedAt: Date.now(),
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/email/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, firstName, source: "popup" }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Something went wrong");
        return;
      }

      setIsSuccess(true);
      setPopupState({ subscribed: true });

      // Close after showing success message
      setTimeout(() => {
        setIsOpen(false);
      }, 3000);
    } catch {
      setError("Failed to subscribe. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300"
      onClick={(e) => e.target === e.currentTarget && handleClose()}
    >
      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        {/* Close button */}
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 p-1 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header gradient */}
        <div className="bg-linear-to-r from-us-primary to-purple-600 p-6 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
            {isSuccess ? (
              <Gift className="w-8 h-8 text-white" />
            ) : (
              <Mail className="w-8 h-8 text-white" />
            )}
          </div>
          <h2 className="font-heading text-2xl font-bold text-white">
            {isSuccess
              ? settings?.success_title || "You're In! 🎉"
              : settings?.title || "Get 10% Off Your First Order"}
          </h2>
        </div>

        {/* Content */}
        <div className="p-6">
          {isSuccess ? (
            <div className="text-center">
              <p className="text-gray-600 mb-4">
                {settings?.success_message ||
                  "Thanks for subscribing! Check your inbox for your welcome email and exclusive discount code."}
              </p>
              <p className="text-sm text-gray-500">
                This popup will close automatically...
              </p>
            </div>
          ) : (
            <>
              <p className="text-gray-600 text-center mb-6">
                {settings?.description ||
                  "Join our newsletter and get exclusive tips, early access to new products, and a special discount on your first purchase."}
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Input
                    type="text"
                    placeholder="First name (optional)"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full"
                  />
                </div>
                <div>
                  <Input
                    type="email"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    className="w-full"
                  />
                </div>

                {error && (
                  <p className="text-red-500 text-sm text-center">{error}</p>
                )}

                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-us-primary hover:bg-purple-600 text-white font-semibold py-3 rounded-full transition-all duration-300"
                >
                  {isLoading
                    ? "Subscribing..."
                    : settings?.button_text || "Get My 10% Off"}
                </Button>
              </form>

              <p className="text-xs text-gray-400 text-center mt-4">
                {settings?.footer_text || "No spam, ever. Unsubscribe anytime."}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default NewsletterPopup;
