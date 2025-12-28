import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface RecentlyViewedItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string | null;
  type: "product" | "bundle";
  viewedAt: number;
}

interface RecentlyViewedState {
  items: RecentlyViewedItem[];
  addItem: (item: Omit<RecentlyViewedItem, "viewedAt">) => void;
  getProducts: () => RecentlyViewedItem[];
  getBundles: () => RecentlyViewedItem[];
  getAll: () => RecentlyViewedItem[];
  clearAll: () => void;
}

const MAX_ITEMS = 10;

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (item) => {
        set((state) => {
          // Remove existing item with same id OR same slug (to prevent duplicates and move to front)
          const filtered = state.items.filter(
            (i) => i.id !== item.id && i.slug !== item.slug
          );

          // Add new item at the beginning with fresh data
          const newItems = [
            { ...item, viewedAt: Date.now() },
            ...filtered,
          ].slice(0, MAX_ITEMS);

          return { items: newItems };
        });
      },

      getProducts: () => {
        return get().items.filter((item) => item.type === "product");
      },

      getBundles: () => {
        return get().items.filter((item) => item.type === "bundle");
      },

      getAll: () => {
        return get().items;
      },

      clearAll: () => {
        set({ items: [] });
      },
    }),
    {
      name: "recently-viewed-storage",
    }
  )
);
