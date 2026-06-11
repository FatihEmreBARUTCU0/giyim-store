"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/AuthContext";
import { CartProvider, useCart } from "@/lib/CartContext";
import { CouponProvider } from "@/lib/CouponContext";
import { SearchProvider } from "@/lib/SearchContext";
import { WishlistProvider } from "@/lib/WishlistContext";

function CouponBridge({ children }: { children: ReactNode }) {
  const { totalPrice } = useCart();
  return <CouponProvider subtotal={totalPrice}>{children}</CouponProvider>;
}

export default function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <CartProvider>
        <CouponBridge>
          <WishlistProvider>
            <SearchProvider>{children}</SearchProvider>
          </WishlistProvider>
        </CouponBridge>
      </CartProvider>
    </AuthProvider>
  );
}
