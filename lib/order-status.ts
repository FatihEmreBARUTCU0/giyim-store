export const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Ödeme bekleniyor",
  paid: "Ödendi",
  pending: "Hazırlanıyor",
  processing: "İşleniyor",
  shipped: "Kargoda",
  delivered: "Teslim edildi",
  cancelled: "İptal edildi",
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  awaiting_payment: "text-neutral-600 bg-neutral-100",
  paid: "text-blue-700 bg-blue-50",
  pending: "text-yellow-700 bg-yellow-50",
  processing: "text-yellow-700 bg-yellow-50",
  shipped: "text-purple-700 bg-purple-50",
  delivered: "text-green-700 bg-green-50",
  cancelled: "text-red-700 bg-red-50",
};

export const CONFIRMED_ORDER_STATUSES = [
  "paid",
  "pending",
  "processing",
  "shipped",
  "delivered",
] as const;

export function formatOrderStatus(status: string): string {
  return ORDER_STATUS_LABELS[status] ?? status;
}
