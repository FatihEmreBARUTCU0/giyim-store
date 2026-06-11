export const FREE_SHIPPING_THRESHOLD = 500;
export const SHIPPING_COST = 49.9;

export function formatPrice(price: number) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
  }).format(price);
}

export function calculateShipping(subtotal: number, itemCount: number) {
  if (itemCount === 0 || subtotal >= FREE_SHIPPING_THRESHOLD) {
    return 0;
  }
  return SHIPPING_COST;
}
