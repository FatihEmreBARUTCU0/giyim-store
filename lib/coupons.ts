export type Coupon = {
  code: string;
  label: string;
  type: "percent" | "fixed";
  value: number;
  maxUsesPerUser?: number;
};

export const COUPONS: Record<string, Coupon> = {
  HOSGELDIN: {
    code: "HOSGELDIN",
    label: "%10 indirim",
    type: "percent",
    value: 10,
    maxUsesPerUser: 1,
  },
  ATELIER50: {
    code: "ATELIER50",
    label: "50₺ indirim",
    type: "fixed",
    value: 50,
    maxUsesPerUser: 1,
  },
};

export function findCoupon(code: string): Coupon | null {
  const normalized = code.trim().toUpperCase();
  return COUPONS[normalized] ?? null;
}

export function calculateDiscount(subtotal: number, coupon: Coupon): number {
  if (subtotal <= 0) return 0;

  if (coupon.type === "percent") {
    return Math.round(subtotal * (coupon.value / 100) * 100) / 100;
  }

  return Math.min(coupon.value, subtotal);
}
