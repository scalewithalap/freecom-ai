"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { Product } from "@/lib/data/products";
import {
  calculateVolumeDiscount,
  getNextTierProgress,
  VolumeTier,
} from "@/lib/volume-tiers";
import { useVolumeTierStore } from "@/lib/store/volume-tier-store";

export interface CartItem {
  product: Product;
  quantity: number;
}

/**
 * Validate that a product has all required fields
 * Returns true if product is valid for cart
 */
function isValidProduct(product: unknown): product is Product {
  if (!product || typeof product !== "object") {
    return false;
  }

  const p = product as Record<string, unknown>;

  // Required fields for a valid product
  if (typeof p.id !== "string" || !p.id.trim()) {
    console.error("Cart: Invalid product - missing or invalid id");
    return false;
  }

  if (typeof p.name !== "string" || !p.name.trim()) {
    console.error("Cart: Invalid product - missing or invalid name");
    return false;
  }

  if (typeof p.price !== "number" || isNaN(p.price) || p.price < 0) {
    console.error("Cart: Invalid product - missing or invalid price");
    return false;
  }

  return true;
}

/**
 * Validate cart items when restoring from localStorage
 * Filters out any corrupted or invalid items
 */
function validateCartItems(items: unknown): CartItem[] {
  if (!Array.isArray(items)) {
    return [];
  }

  return items.filter((item): item is CartItem => {
    if (!item || typeof item !== "object") {
      return false;
    }

    const cartItem = item as Record<string, unknown>;

    // Validate quantity
    if (
      typeof cartItem.quantity !== "number" ||
      isNaN(cartItem.quantity) ||
      cartItem.quantity < 1
    ) {
      return false;
    }

    // Validate product
    return isValidProduct(cartItem.product);
  });
}

interface CartStore {
  items: CartItem[];
  isOpen: boolean;

  // Actions
  addItem: (product: Product, suppressDrawer?: boolean) => boolean;
  removeItem: (productId: string) => void;
  setItems: (items: CartItem[]) => void; // For direct checkout
  clearCart: () => void;
  toggleCart: () => void;
  openCart: () => void;
  closeCart: () => void;

  // Computed
  getItemCount: () => number;
  getTotal: () => number;
  getSavings: () => number;
  isInCart: (productId: string) => boolean;

  // Volume tier methods
  getVolumeDiscount: () => {
    tier: VolumeTier | null;
    discountPercent: number;
    discountAmount: number;
    newTotal: number;
  };
  getNextTierInfo: () => {
    currentTier: VolumeTier | null;
    nextTier: VolumeTier | null;
    itemsNeeded: number;
    message: string;
  } | null;
  getFinalTotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      addItem: (product: Product, suppressDrawer?: boolean): boolean => {
        // Validate product before adding
        if (!isValidProduct(product)) {
          console.error("Cart: Attempted to add invalid product", product);
          return false;
        }

        const currentItems = get().items;
        const existingItem = currentItems.find(
          (item) => item.product.id === product.id
        );

        if (existingItem) {
          // Digital products shouldn't have quantity > 1
          // Item is already in cart, just open the cart drawer (unless suppressed)
          if (!suppressDrawer) {
            set({ isOpen: true });
          }
          return true;
        } else {
          set({ items: [...currentItems, { product, quantity: 1 }] });
        }

        // Open cart drawer when item is added (unless suppressed)
        if (!suppressDrawer) {
          set({ isOpen: true });
        }
        return true;
      },

      removeItem: (productId: string) => {
        if (!productId || typeof productId !== "string") {
          console.error("Cart: Invalid productId for removeItem");
          return;
        }
        set({
          items: get().items.filter((item) => item.product.id !== productId),
        });
      },

      clearCart: () => {
        set({ items: [] });
      },

      setItems: (items: CartItem[]) => {
        // Validate all items before setting
        const validItems = validateCartItems(items);
        if (validItems.length !== items.length) {
          console.warn(
            `Cart: Filtered ${items.length - validItems.length} invalid items`
          );
        }
        set({ items: validItems });
      },

      toggleCart: () => {
        set({ isOpen: !get().isOpen });
      },

      openCart: () => {
        set({ isOpen: true });
      },

      closeCart: () => {
        set({ isOpen: false });
      },

      getItemCount: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getTotal: () => {
        return get().items.reduce(
          (total, item) => total + item.product.price * item.quantity,
          0
        );
      },

      getSavings: () => {
        return get().items.reduce((total, item) => {
          const originalPrice =
            item.product.originalPrice || item.product.price;
          const savings = (originalPrice - item.product.price) * item.quantity;
          return total + savings;
        }, 0);
      },

      isInCart: (productId: string) => {
        return get().items.some((item) => item.product.id === productId);
      },

      // Volume tier discount methods
      getVolumeDiscount: () => {
        const itemCount = get().getItemCount();
        const subtotal = get().getTotal();

        // Try to use dynamic tiers from store, fall back to hardcoded
        const volumeTierStore = useVolumeTierStore.getState();
        if (volumeTierStore.isLoaded) {
          return volumeTierStore.calculateDiscount(itemCount, subtotal);
        }
        // Fallback to hardcoded tiers if store not loaded yet
        return calculateVolumeDiscount(itemCount, subtotal);
      },

      getNextTierInfo: () => {
        const itemCount = get().getItemCount();
        return getNextTierProgress(itemCount);
      },

      getFinalTotal: () => {
        const subtotal = get().getTotal();
        const volumeDiscount = get().getVolumeDiscount();
        return subtotal - volumeDiscount.discountAmount;
      },
    }),
    {
      name: "zero-headache-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }), // Only persist items, not isOpen state
      // Custom merge to validate items when rehydrating from localStorage
      merge: (persistedState, currentState) => {
        const persisted = persistedState as { items?: unknown } | undefined;
        const validatedItems = validateCartItems(persisted?.items);
        return {
          ...currentState,
          items: validatedItems,
        };
      },
    }
  )
);
