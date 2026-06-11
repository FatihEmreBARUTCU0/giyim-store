const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PAYMENT_INTENT_REGEX = /^pi_[a-zA-Z0-9]+$/;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function isValidPaymentIntentId(value: string): boolean {
  return PAYMENT_INTENT_REGEX.test(value.trim());
}

export type SiparisIdentifiers = {
  orderId: string;
  accessToken: string;
  paymentIntentId: string;
};

export function parseSiparisIdentifiers(body: {
  orderId?: string;
  accessToken?: string;
  paymentIntentId?: string;
}): { error: string } | SiparisIdentifiers {
  const orderId = body.orderId?.trim() ?? "";
  const accessToken = body.accessToken?.trim() ?? "";
  const paymentIntentId = body.paymentIntentId?.trim() ?? "";

  if (!orderId || !accessToken || !paymentIntentId) {
    return { error: "Ödeme bilgisi eksik." };
  }

  if (!isValidUuid(orderId)) {
    return { error: "Geçersiz sipariş kimliği." };
  }

  if (!isValidUuid(accessToken)) {
    return { error: "Geçersiz erişim anahtarı." };
  }

  if (!isValidPaymentIntentId(paymentIntentId)) {
    return { error: "Geçersiz ödeme kimliği." };
  }

  return { orderId, accessToken, paymentIntentId };
}

export function parseImageUrl(
  url: string | null | undefined,
): { ok: true; value: string | null } | { ok: false } {
  if (!url?.trim()) {
    return { ok: true, value: null };
  }

  const trimmed = url.trim();

  try {
    const parsed = new URL(trimmed);
    const httpsOnly =
      parsed.protocol === "https:" ||
      (process.env.NODE_ENV !== "production" && parsed.protocol === "http:");

    if (!httpsOnly) {
      return { ok: false };
    }

    return { ok: true, value: trimmed };
  } catch {
    return { ok: false };
  }
}
