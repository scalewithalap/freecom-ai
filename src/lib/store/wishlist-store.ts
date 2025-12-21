"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

interface WishlistStore {
  savedItems: string[]; // Product IDs
  isLoading: boolean;

  // Actions
  addItem: (productId: string) => void;
  removeItem: (productId: string) => void;
  toggleItem: (productId: string) => void;
  setSavedItems: (items: string[]) => void;
  setLoading: (loading: boolean) => void;
  clearWishlist: () => void;

  // Check
  isSaved: (productId: string) => boolean;

  // Sync with server
  syncWithServer: () => Promise<void>;
}

export const useWishlistStore = create<WishlistStore>()(
  persist(
    (set, get) => ({
      savedItems: [],
      isLoading: false,

      addItem: (productId: string) => {
        const currentItems = get().savedItems;
        if (!currentItems.includes(productId)) {
          set({ savedItems: [...currentItems, productId] });
          // Sync to server in background
          fetch("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          }).catch(console.error);
        }
      },

      removeItem: (productId: string) => {
        set({
          savedItems: get().savedItems.filter((id) => id !== productId),
        });
        // Sync to server in background
        fetch("/api/wishlist", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId }),
        }).catch(console.error);
      },

      toggleItem: (productId: string) => {
        const isSaved = get().savedItems.includes(productId);
        if (isSaved) {
          get().removeItem(productId);
        } else {
          get().addItem(productId);
        }
      },

      setSavedItems: (items: string[]) => {
        set({ savedItems: items });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      clearWishlist: () => {
        set({ savedItems: [] });
      },

      isSaved: (productId: string) => {
        return get().savedItems.includes(productId);
      },

      syncWithServer: async () => {
        try {
          set({ isLoading: true });
          const response = await fetch("/api/wishlist");
          if (response.ok) {
            const data = await response.json();
            if (data.savedItems && Array.isArray(data.savedItems)) {
              set({ savedItems: data.savedItems });
            }
          }
        } catch (error) {
          console.error("Failed to sync wishlist:", error);
        } finally {
          set({ isLoading: false });
        }
      },
    }),
    {
      name: "zero-headache-wishlist",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ savedItems: state.savedItems }),
    }
  )
);
