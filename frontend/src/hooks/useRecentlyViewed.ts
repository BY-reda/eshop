import { useState, useEffect } from "react";
import { type Product } from "@/data/products";

const STORAGE_KEY = "eshop_recently_viewed";
const MAX_ITEMS = 4;
// Version bump clears stale data from old mock products
const STORAGE_VERSION = "v3";
const VERSION_KEY = "eshop_rv_version";

export function useRecentlyViewed() {
  const [items, setItems] = useState<Product[]>([]);

  useEffect(() => {
    // If version mismatch, clear the old data entirely
    if (localStorage.getItem(VERSION_KEY) !== STORAGE_VERSION) {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.setItem(VERSION_KEY, STORAGE_VERSION);
      setItems([]);
      return;
    }
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Also clear any legacy numeric IDs just in case
        const filtered = parsed.filter((p: Product) => !/^\d+$/.test(p.id));
        setItems(filtered);
      } catch (e) {
        console.error("Failed to parse recently viewed", e);
      }
    }
  }, []);

  const addViewedProduct = (product: Product) => {
    setItems((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const updated = [product, ...filtered].slice(0, MAX_ITEMS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  return { items, addViewedProduct };
}
