"use client";

import { useState, useEffect } from "react";
import { X, Loader2, Sparkles, Zap, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";

interface CreditPack {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  credits: number;
  price: number;
  pricePerCredit: string;
  isPopular: boolean;
  paddlePriceId: string | null;
}

interface TopupModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCredits?: number;
}

export function TopupModal({
  isOpen,
  onClose,
  currentCredits = 0,
}: TopupModalProps) {
  const [packs, setPacks] = useState<CreditPack[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [isPurchasing, setIsPurchasing] = useState(false);

  // Fetch credit packs
  useEffect(() => {
    if (isOpen) {
      fetchPacks();
    }
  }, [isOpen]);

  const fetchPacks = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/credits/topup");
      if (response.ok) {
        const data = await response.json();
        setPacks(data.packs || []);
      }
    } catch (error) {
      console.error("Error fetching credit packs:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePurchase = async () => {
    if (!selectedPack) return;

    setIsPurchasing(true);
    try {
      const response = await fetch("/api/credits/topup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packSlug: selectedPack }),
      });

      if (response.ok) {
        const data = await response.json();

        // Open Paddle checkout
        if (
          data.checkout?.priceId &&
          typeof window !== "undefined" &&
          (
            window as unknown as {
              Paddle?: {
                Checkout?: {
                  open: (options: {
                    items: { priceId: string; quantity: number }[];
                    customData: Record<string, unknown>;
                    settings: Record<string, unknown>;
                  }) => void;
                };
              };
            }
          ).Paddle
        ) {
          const Paddle = (
            window as unknown as {
              Paddle: {
                Checkout: {
                  open: (options: {
                    items: { priceId: string; quantity: number }[];
                    customData: Record<string, unknown>;
                    settings: Record<string, unknown>;
                  }) => void;
                };
              };
            }
          ).Paddle;
          Paddle.Checkout.open({
            items: [{ priceId: data.checkout.priceId, quantity: 1 }],
            customData: data.checkout.customData,
            settings: data.checkout.settings,
          });
          onClose();
        } else {
          console.error("Paddle not available or missing price ID");
        }
      }
    } catch (error) {
      console.error("Error initiating purchase:", error);
    } finally {
      setIsPurchasing(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-50"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed inset-x-4 top-[10%] md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:max-w-lg md:w-full bg-white rounded-2xl shadow-xl z-50 max-h-[80vh] overflow-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-white p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-linear-to-br from-purple-500 to-blue-500 rounded-xl flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">
                    Get More Credits
                  </h2>
                  <p className="text-sm text-gray-500">
                    Top-up credits never expire
                  </p>
                </div>
              </div>
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              {/* Current Balance */}
              <div className="bg-gray-50 rounded-xl p-4 mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Zap className="w-5 h-5 text-purple-600" />
                  <span className="text-gray-600">Current Balance</span>
                </div>
                <span className="text-xl font-bold text-gray-900">
                  {currentCredits} credits
                </span>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-8 h-8 text-purple-600 animate-spin" />
                </div>
              ) : (
                <div className="space-y-4">
                  {packs.map((pack) => (
                    <button
                      key={pack.id}
                      onClick={() => setSelectedPack(pack.slug)}
                      className={`w-full p-4 rounded-xl border-2 transition-all ${
                        selectedPack === pack.slug
                          ? "border-purple-500 bg-purple-50"
                          : "border-gray-200 hover:border-purple-200 hover:bg-gray-50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div
                            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                              selectedPack === pack.slug
                                ? "bg-purple-500 text-white"
                                : "bg-gray-100"
                            }`}
                          >
                            {selectedPack === pack.slug ? (
                              <Check className="w-6 h-6" />
                            ) : (
                              <Sparkles className="w-6 h-6 text-purple-600" />
                            )}
                          </div>
                          <div className="text-left">
                            <div className="flex items-center gap-2">
                              <h3 className="font-bold text-gray-900">
                                {pack.name}
                              </h3>
                              {pack.isPopular && (
                                <span className="px-2 py-0.5 bg-purple-500 text-white text-xs font-medium rounded-full">
                                  Best Value
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-500">
                              {pack.description}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-bold text-gray-900">
                            ${pack.price}
                          </p>
                          <p className="text-sm text-gray-500">
                            {pack.credits} credits · ${pack.pricePerCredit}
                            /credit
                          </p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="sticky bottom-0 bg-white p-6 border-t border-gray-100">
              <Button
                onClick={handlePurchase}
                disabled={!selectedPack || isPurchasing}
                className="w-full bg-linear-to-r from-purple-600 to-blue-600 hover:from-purple-600 hover:to-blue-700 text-white rounded-xl py-3"
              >
                {isPurchasing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    Purchase Credits
                  </>
                )}
              </Button>
              <p className="text-xs text-center text-gray-500 mt-3">
                Secure payment via Paddle. Credits are added instantly.
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
