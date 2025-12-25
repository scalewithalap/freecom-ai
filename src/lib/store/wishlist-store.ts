"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// Sync status for tracking background operations
type SyncStatus = "idle" | "syncing" | "error" | "success";

interface WishlistStore {
  savedItems: string[]; // Product IDs
  isLoading: boolean;
  syncStatus: SyncStatus;
  lastSyncError: string | null;

  // Actions
  addItem: (productId: string) => Promise<boolean>;
  removeItem: (productId: string) => Promise<boolean>;
  toggleItem: (productId: string) => Promise<boolean>;
  setSavedItems: (items: string[]) => void;
  setLoading: (loading: boolean) => void;
  clearWishlist: () => void;

  // Check
  isSaved: (productId: string) => boolean;

  // Sync with server
  syncWithServer: () => Promise<void>;
}

/**
 * Retry a fetch operation with exponential backoff
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  maxRetries: number = 2
): Promise<Response> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.ok || response.status < 500) {
        return response;
      }
      // Server error - might be transient, retry
      lastError = new Error(`Server error: ${response.status}`);
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));
    }

    // Wait before retrying (exponential backoff)
    if (attempt < maxRetries) {
      await new Promise((resolve) =>
        setTimeout(resolve, Math.pow(2, attempt) * 500)
      );
    }
  }

  throw lastError || new Error("Unknown fetch error");
}

export const useWishlistStore = create<WishlistStore>()(
  persist(
    (set, get) => ({
      savedItems: [],
      isLoading: false,
      syncStatus: "idle" as SyncStatus,
      lastSyncError: null,

      addItem: async (productId: string): Promise<boolean> => {
        const currentItems = get().savedItems;
        if (currentItems.includes(productId)) {
          return true; // Already saved
        }

        // Optimistic update
        set({
          savedItems: [...currentItems, productId],
          syncStatus: "syncing",
          lastSyncError: null,
        });

        try {
          const response = await fetchWithRetry("/api/wishlist", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });

          if (!response.ok) {
            throw new Error(`Failed to save item: ${response.status}`);
          }

          set({ syncStatus: "success" });
          return true;
        } catch (error) {
          // Rollback on failure
          const errorMessage =
            error instanceof Error ? error.message : "Failed to save item";
          console.error("Wishlist add failed:", errorMessage);

          set({
            savedItems: currentItems, // Rollback
            syncStatus: "error",
            lastSyncError: errorMessage,
          });

          return false;
        }
      },

      removeItem: async (productId: string): Promise<boolean> => {
        const currentItems = get().savedItems;
        if (!currentItems.includes(productId)) {
          return true; // Already removed
        }

        // Optimistic update
        set({
          savedItems: currentItems.filter((id) => id !== productId),
          syncStatus: "syncing",
          lastSyncError: null,
        });

        try {
          const response = await fetchWithRetry("/api/wishlist", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productId }),
          });

          if (!response.ok) {
            throw new Error(`Failed to remove item: ${response.status}`);
          }

          set({ syncStatus: "success" });
          return true;
        } catch (error) {
          // Rollback on failure
          const errorMessage =
            error instanceof Error ? error.message : "Failed to remove item";
          console.error("Wishlist remove failed:", errorMessage);

          set({
            savedItems: currentItems, // Rollback
            syncStatus: "error",
            lastSyncError: errorMessage,
          });

          return false;
        }
      },

      toggleItem: async (productId: string): Promise<boolean> => {
        const isSaved = get().savedItems.includes(productId);
        if (isSaved) {
          return get().removeItem(productId);
        } else {
          return get().addItem(productId);
        }
      },

      setSavedItems: (items: string[]) => {
        set({ savedItems: items });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      clearWishlist: () => {
        set({ savedItems: [], syncStatus: "idle", lastSyncError: null });
      },

      isSaved: (productId: string) => {
        return get().savedItems.includes(productId);
      },

      syncWithServer: async () => {
        try {
          set({ isLoading: true, syncStatus: "syncing", lastSyncError: null });

          const response = await fetchWithRetry("/api/wishlist", {
            method: "GET",
          });

          if (response.ok) {
            const data = await response.json();
            if (data.savedItems && Array.isArray(data.savedItems)) {
              set({ savedItems: data.savedItems, syncStatus: "success" });
            }
          } else {
            throw new Error(`Sync failed: ${response.status}`);
          }
        } catch (error) {
          const errorMessage =
            error instanceof Error ? error.message : "Failed to sync wishlist";
          console.error("Wishlist sync failed:", errorMessage);
          set({ syncStatus: "error", lastSyncError: errorMessage });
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
