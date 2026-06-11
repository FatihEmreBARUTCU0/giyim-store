import { createStripeClient } from "@/app/api/_lib/stripe";

export async function refundPaymentIntent(
  paymentIntentId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const stripe = createStripeClient();
    await stripe.refunds.create({ payment_intent: paymentIntentId });
    return { ok: true };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "İade işlemi başarısız.";
    console.error("[refund] Stripe iade hatası:", message);
    return { ok: false, error: message };
  }
}
