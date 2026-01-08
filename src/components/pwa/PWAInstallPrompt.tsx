"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Download,
  X,
  Smartphone,
  Monitor,
  Sparkles,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSInstructions, setShowIOSInstructions] = useState(false);

  useEffect(() => {
    // Check if already installed
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
      return;
    }

    // Check if iOS
    const isIOSDevice =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    setIsIOS(isIOSDevice);

    // Listen for install prompt
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);

      // Show prompt after delay if not dismissed before
      const dismissed = localStorage.getItem("pwa-prompt-dismissed");
      if (!dismissed) {
        setTimeout(() => setShowPrompt(true), 5000);
      }
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    // Check if app was installed
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;

    if (outcome === "accepted") {
      setIsInstalled(true);
    }

    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem("pwa-prompt-dismissed", "true");
  };

  const handleShowIOSInstructions = () => {
    setShowIOSInstructions(true);
    setShowPrompt(false);
  };

  // Don't render if already installed
  if (isInstalled) return null;

  return (
    <>
      {/* Floating Install Banner */}
      <AnimatePresence>
        {showPrompt && (deferredPrompt || isIOS) && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-20 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:max-w-sm z-50"
          >
            <div className="bg-white/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/60 p-5 relative overflow-hidden">
              {/* Gradient accent */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-linear-to-r from-zh-primary to-purple-600" />

              <button
                onClick={handleDismiss}
                className="absolute top-3 right-3 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-4 h-4 text-gray-400" />
              </button>

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-xl bg-linear-to-br from-zh-primary/10 to-purple-600/10 flex items-center justify-center shrink-0">
                  <div className="w-10 h-10 rounded-lg bg-linear-to-br from-zh-primary to-purple-600 flex items-center justify-center">
                    <Download className="w-5 h-5 text-white" />
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="font-heading font-bold text-zh-headline">
                      Install App
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-linear-to-r from-zh-primary/10 to-purple-600/10 rounded-full text-xs font-medium text-zh-primary">
                      <Sparkles className="w-3 h-3" />
                      Free
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-3">
                    Get fast access, offline browsing, and exclusive
                    notifications.
                  </p>

                  {isIOS ? (
                    <Button
                      onClick={handleShowIOSInstructions}
                      className="w-full bg-linear-to-r from-zh-primary to-purple-600 hover:opacity-90 text-white font-bold rounded-xl"
                    >
                      <Smartphone className="w-4 h-4 mr-2" />
                      Add to Home Screen
                    </Button>
                  ) : (
                    <Button
                      onClick={handleInstall}
                      className="w-full bg-linear-to-r from-zh-primary to-purple-600 hover:opacity-90 text-white font-bold rounded-xl"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Install Now
                    </Button>
                  )}
                </div>
              </div>

              {/* Features */}
              <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-3 gap-2 text-center">
                {[
                  { icon: Smartphone, label: "Mobile" },
                  { icon: Monitor, label: "Desktop" },
                  { icon: Check, label: "Offline" },
                ].map((feature, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <feature.icon className="w-4 h-4 text-gray-400" />
                    <span className="text-xs text-gray-500">
                      {feature.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* iOS Instructions Modal */}
      <AnimatePresence>
        {showIOSInstructions && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
            onClick={() => setShowIOSInstructions(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-linear-to-br from-zh-primary/10 to-purple-600/10 flex items-center justify-center mx-auto mb-4">
                  <Smartphone className="w-8 h-8 text-zh-primary" />
                </div>
                <h3 className="font-heading font-bold text-xl text-zh-headline mb-2">
                  Add to Home Screen
                </h3>
                <p className="text-sm text-gray-600">
                  Follow these steps to install the app on your iPhone or iPad:
                </p>
              </div>

              <div className="space-y-4 mb-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600 shrink-0">
                    1
                  </div>
                  <p className="text-sm text-gray-700 pt-1">
                    Tap the <strong>Share</strong> button in Safari's toolbar
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600 shrink-0">
                    2
                  </div>
                  <p className="text-sm text-gray-700 pt-1">
                    Scroll down and tap <strong>"Add to Home Screen"</strong>
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold text-gray-600 shrink-0">
                    3
                  </div>
                  <p className="text-sm text-gray-700 pt-1">
                    Tap <strong>"Add"</strong> to install the app
                  </p>
                </div>
              </div>

              <Button
                onClick={() => setShowIOSInstructions(false)}
                className="w-full bg-linear-to-r from-zh-primary to-purple-600 text-white font-bold rounded-xl"
              >
                Got it!
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// Standalone Install Button for Header/Footer
export function PWAInstallButton({
  variant = "default",
}: {
  variant?: "default" | "minimal";
}) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(display-mode: standalone)").matches) {
      setIsInstalled(true);
      return;
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
    }
    setDeferredPrompt(null);
  };

  if (isInstalled || !deferredPrompt) return null;

  if (variant === "minimal") {
    return (
      <button
        onClick={handleInstall}
        className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 hover:text-zh-primary transition-colors"
      >
        <Download className="w-4 h-4" />
        Install App
      </button>
    );
  }

  return (
    <Button
      onClick={handleInstall}
      variant="outline"
      className="flex items-center gap-2 rounded-full border-zh-primary/30 text-zh-primary hover:bg-zh-primary/5"
    >
      <Download className="w-4 h-4" />
      Install App
    </Button>
  );
}
