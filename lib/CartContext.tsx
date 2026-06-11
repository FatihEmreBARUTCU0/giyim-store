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

export type CartItem = {
  id: string;
  name: string;
  price: number;
  image_url: string;
  size: string;
  quantity: number;
  stock: number;
};

type CartContextValue = {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  isHydrated: boolean;
  addToCart: (item: CartItem) => void;
  removeFromCart: (id: string, size: string) => void;
  updateQuantity: (id: string, size: string, quantity: number) => void;
  clearCart: () => void;
  syncFromServer: () => Promise<void>;
};

const CartContext = createContext<CartContextValue | null>(null);
const STORAGE_KEY = "atelier-cart";

function isSameItem(item: CartItem, id: string, size: string) {
  return item.id === id && item.size === size;
}

function clampQuantity(quantity: number, stock: number) {
  return Math.max(1, Math.min(quantity, stock));
}

function isValidCartItem(item: unknown): item is CartItem {
  if (!item || typeof item !== "object") return false;
  const cartItem = item as CartItem;
  return (
    typeof cartItem.id === "string" &&
    typeof cartItem.name === "string" &&
    typeof cartItem.price === "number" &&
    typeof cartItem.image_url === "string" &&
    typeof cartItem.size === "string" &&
    typeof cartItem.quantity === "number" &&
    cartItem.quantity >= 1 &&
    typeof cartItem.stock === "number" &&
    cartItem.stock >= 0
  );
}

function loadCartFromStorage(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCartItem);
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setItems(loadCartFromStorage());
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items, isHydrated]);

  const syncFromServer = useCallback(async () => {
    const currentItems = loadCartFromStorage();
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
          if (!product || !product.is_active || product.stock <= 0) {
            return [];
          }
          return [
            {
              ...item,
              name: product.name,
              price: product.price,
              stock: product.stock,
              image_url: product.image_url ?? item.image_url,
              quantity: clampQuantity(item.quantity, product.stock),
            },
          ];
        }),
      );
    } catch {
      // Mevcut sepet korunur
    }
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    void syncFromServer();
  }, [isHydrated, syncFromServer]);

  const addToCart = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((i) => isSameItem(i, item.id, item.size));
      if (existing) {
        return prev.map((i) =>
          isSameItem(i, item.id, item.size)
            ? {
                ...i,
                stock: item.stock,
                quantity: clampQuantity(
                  i.quantity + item.quantity,
                  item.stock,
                ),
              }
            : i,
        );
      }
      return [
        ...prev,
        {
          ...item,
          quantity: clampQuantity(item.quantity, item.stock),
        },
      ];
    });
  }, []);

  const removeFromCart = useCallback((id: string, size: string) => {
    setItems((prev) => prev.filter((i) => !isSameItem(i, id, size)));
  }, []);

  const updateQuantity = useCallback(
    (id: string, size: string, quantity: number) => {
      if (quantity <= 0) {
        setItems((prev) => prev.filter((i) => !isSameItem(i, id, size)));
        return;
      }
      setItems((prev) =>
        prev.map((i) =>
          isSameItem(i, id, size)
            ? { ...i, quantity: clampQuantity(quantity, i.stock) }
            : i,
        ),
      );
    },
    [],
  );

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const value = useMemo(
    () => ({
      items,
      totalItems,
      totalPrice,
      isHydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      syncFromServer,
    }),
    [
      items,
      totalItems,
      totalPrice,
      isHydrated,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      syncFromServer,
    ],
  );

  return (
    <CartContext.Provider value={value}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
