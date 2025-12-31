"use client";

import { create } from "zustand";
import { VolumeTier } from "@/lib/volume-tiers";

interface VolumeTierStore {
  enabled: boolean;
  tiers: VolumeTier[];
  isLoaded: boolean;
  isLoading: boolean;
  error: string | null;
  fetchTiers: () => Promise<void>;
  getTier: (itemCount: number) => VolumeTier | null;
  calculateDiscount: (
    itemCount: number,
    subtotal: number
  ) => {
    tier: VolumeTier | null;
    discountPercent: number;
    discountAmount: number;
    newTotal: number;
  };
}

// Default tiers (used as fallback)
const DEFAULT_TIERS: VolumeTier[] = [
  { minItems: 3, maxItems: 4, discountPercent: 5, label: "Starter Pack" },
  { minItems: 5, maxItems: 7, discountPercent: 10, label: "Power Pack" },
  { minItems: 8, maxItems: null, discountPercent: 15, label: "Ultimate Pack" },
];

export const useVolumeTierStore = create<VolumeTierStore>((set, get) => ({
  enabled: true,
  tiers: DEFAULT_TIERS,
  isLoaded: false,
  isLoading: false,
  error: null,

  fetchTiers: async () => {
    // Don't fetch again if already loaded or loading
    if (get().isLoaded || get().isLoading) return;

    set({ isLoading: true, error: null });

    try {
      const res = await fetch("/api/cart/volume-tiers");
      if (res.ok) {
        const data = await res.json();
        set({
          enabled: data.enabled ?? true,
          tiers: data.tiers?.length > 0 ? data.tiers : DEFAULT_TIERS,
          isLoaded: true,
          isLoading: false,
        });
      } else {
        throw new Error("Failed to fetch volume tiers");
      }
    } catch (err) {
      console.error("Error fetching volume tiers:", err);
      // Use defaults on error
      set({
        enabled: true,
        tiers: DEFAULT_TIERS,
        isLoaded: true,
        isLoading: false,
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  },

  getTier: (itemCount: number) => {
    const { enabled, tiers } = get();
    if (!enabled) return null;

    for (const tier of tiers) {
      if (
        itemCount >= tier.minItems &&
        (tier.maxItems === null || itemCount <= tier.maxItems)
      ) {
        return tier;
      }
    }
    return null;
  },

  calculateDiscount: (itemCount: number, subtotal: number) => {
    const tier = get().getTier(itemCount);

    if (!tier) {
      return {
        tier: null,
        discountPercent: 0,
        discountAmount: 0,
        newTotal: subtotal,
      };
    }

    const discountAmount = (subtotal * tier.discountPercent) / 100;
    const newTotal = subtotal - discountAmount;

    return {
      tier,
      discountPercent: tier.discountPercent,
      discountAmount: Math.round(discountAmount * 100) / 100,
      newTotal: Math.round(newTotal * 100) / 100,
    };
  },
}));
