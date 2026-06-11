export const PLACEHOLDER_CHECKOUT_EMAIL = "beklemede@checkout.local";

export function formatShortOrderId(id: string): string {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export function normalizeOrderNumberInput(input: string): string {
  return input.trim().replace(/^#/, "").replace(/[\s-]/g, "").toLowerCase();
}

/** Sipariş UUID'si ile kullanıcı girdisini karşılaştırır (8 hane veya tam UUID). */
export function orderNumberMatches(
  orderId: string,
  normalizedInput: string,
): boolean {
  const input = normalizedInput.toLowerCase();
  if (!input) return false;

  const idHex = orderId.replace(/-/g, "").toLowerCase();
  const idText = orderId.toLowerCase();

  if (idHex === input || idText === input) return true;
  if (input.length === 8 && idHex.startsWith(input)) return true;

  return false;
}

export function isFullUuid(value: string): boolean {
  return /^[0-9a-f]{32}$/i.test(value) ||
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      value,
    );
}

export function toUuidFormat(hex32: string): string {
  const h = hex32.toLowerCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export type ParsedAddress = {
  phone?: string;
  city?: string;
  district?: string;
  streetAddress?: string;
  postalCode?: string;
};

export function parseOrderAddress(address: string): ParsedAddress | null {
  try {
    const parsed = JSON.parse(address) as ParsedAddress;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function formatOrderItemLine(
  name: string,
  quantity: number,
  size?: string | null,
): string {
  const base = `${name} × ${quantity}`;
  if (size?.trim()) {
    return `${base} — Beden: ${size.trim()}`;
  }
  return base;
}
