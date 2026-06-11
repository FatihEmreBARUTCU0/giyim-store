"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type WishlistItem = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
};

type WishlistContextValue = {
  items: WishlistItem[];
  totalItems: number;
  isHydrated: boolean;
  isFavorite: (id: string) => boolean;
  toggleFavorite: (item: WishlistItem) => void;
  removeFavorite: (id: string) => void;
  syncFromServer: () => Promise<void>;
};

const WishlistContext = createContext<WishlistContextValue | null>(null);
const STORAGE_KEY = "atelier-wishlist";

function isValidWishlistItem(item: unknown): item is WishlistItem {
  if (!item || typeof item !== "object") return false;
  const w = item as WishlistItem;
  return (
    typeof w.id === "string" &&
    typeof w.name === "string" &&
    typeof w.price === "number" &&
    (w.image_url === null || typeof w.image_url === "string") &&
    typeof w.stock === "number"
  );
}

function loadWishlist(): WishlistItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidWishlistItem);
  } catch {
    return [];
  }
}

export function WishlistProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setItems(loadWishlist());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, isHydrated]);

  const syncFromServer = useCallback(async () => {
    const currentItems = loadWishlist();
    if (currentItems.length === 0) return;

    try {
      const response = await fetch("/api/cart/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productIds: currentItems.map((item) => item.id),
        }),
      });

      if (!response.ok) return;

      const data = (await response.json()) as {
        products: Array<{
          id: string;
          name: string;
          price: number;
          stock: number;
          image_url: string | null;
          is_active: boolean;
        }>;
      };

      const productMap = new Map(
        data.products.map((product) => [product.id, product]),
      );

      setItems((prev) =>
        prev.flatMap((item) => {
          const product = productMap.get(item.id);
          if (!product || !product.is_active) return [];
          return [
            {
              id: product.id,
              name: product.name,
              price: product.price,
              stock: product.stock,
              image_url: product.image_url,
            },
          ];
        }),
      );
    } catch {
      // Mevcut favoriler korunur
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void syncFromServer();
  }, [isHydrated, syncFromServer]);

  const isFavorite = useCallback(
    (id: string) => items.some((item) => item.id === id),
    [items],
  );

  const toggleFavorite = useCallback((item: WishlistItem) => {
    setItems((prev) => {
      const exists = prev.some((i) => i.id === item.id);
      if (exists) return prev.filter((i) => i.id !== item.id);
      return [...prev, item];
    });
  }, []);

  const removeFavorite = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const totalItems = items.length;

  const value = useMemo(
    () => ({
      items,
      totalItems,
      isHydrated,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      syncFromServer,
    }),
    [
      items,
      totalItems,
      isHydrated,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      syncFromServer,
    ],
  );

  return (
    <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error("useWishlist must be used within WishlistProvider");
  return ctx;
}
