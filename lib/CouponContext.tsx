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
import {
  calculateDiscount,
  findCoupon,
  type Coupon,
} from "@/lib/coupons";

type CouponContextValue = {
  appliedCoupon: Coupon | null;
  discount: number;
  applyCouponCode: (code: string) => { ok: true } | { ok: false; error: string };
  removeCoupon: () => void;
};

const CouponContext = createContext<CouponContextValue | null>(null);
const STORAGE_KEY = "atelier-coupon";

export function CouponProvider({
  children,
  subtotal,
}: {
  children: ReactNode;
  subtotal: number;
}) {
  const [couponCode, setCouponCode] = useState<string | null>(null);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && findCoupon(saved)) {
      setCouponCode(saved);
    } else if (saved) {
      localStorage.removeItem(STORAGE_KEY);
    }
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    if (couponCode) {
      localStorage.setItem(STORAGE_KEY, couponCode);
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, [couponCode, isHydrated]);

  const appliedCoupon = couponCode ? findCoupon(couponCode) : null;

  const discount = useMemo(() => {
    if (!appliedCoupon) return 0;
    return calculateDiscount(subtotal, appliedCoupon);
  }, [appliedCoupon, subtotal]);

  const applyCouponCode = useCallback((code: string) => {
    const coupon = findCoupon(code);
    if (!coupon) {
      return { ok: false as const, error: "Geçersiz kupon kodu." };
    }
    setCouponCode(coupon.code);
    return { ok: true as const };
  }, []);

  const removeCoupon = useCallback(() => {
    setCouponCode(null);
  }, []);

  const value = useMemo(
    () => ({ appliedCoupon, discount, applyCouponCode, removeCoupon }),
    [appliedCoupon, discount, applyCouponCode, removeCoupon],
  );

  return (
    <CouponContext.Provider value={value}>{children}</CouponContext.Provider>
  );
}

export function useCoupon() {
  const ctx = useContext(CouponContext);
  if (!ctx) throw new Error("useCoupon must be used within CouponProvider");
  return ctx;
}
