import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { withCheckoutLock } from "@/app/api/_lib/checkout-lock";
import {
  fulfillPaidOrder,
  hasPlaceholderCustomerData,
  isOrderWithinWebhookGracePeriod,
} from "@/app/api/_lib/order-fulfillment";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import { createStripeClient } from "@/app/api/_lib/stripe";
import { getStripeWebhookSecret } from "@/lib/env";

export async function POST(request: Request) {
  let webhookSecret: string;
  try {
    webhookSecret = getStripeWebhookSecret();
  } catch {
    console.error(
      "[webhook/stripe] STRIPE_WEBHOOK_SECRET tanımlı değil; istek reddedildi.",
    );
    return NextResponse.json(
      { error: "Webhook yapılandırması eksik." },
      { status: 500 },
    );
  }

  let stripe;
  try {
    stripe = createStripeClient();
  } catch {
    return NextResponse.json(
      { error: "Stripe yapılandırması eksik." },
      { status: 500 },
    );
  }

  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json({ error: "İmza bulunamadı." }, { status: 401 });
  }

  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("[webhook/stripe] İmza doğrulama hatası:", {
      error: error instanceof Error ? error.message : error,
    });
    return NextResponse.json({ error: "Geçersiz imza." }, { status: 401 });
  }

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = paymentIntent.metadata?.order_id?.trim();

    console.info("[webhook/stripe] Ödeme başarılı:", {
      paymentIntentId: paymentIntent.id,
      orderId,
    });

    if (!orderId) {
      console.warn("[webhook/stripe] order_id metadata eksik, atlanıyor:", {
        paymentIntentId: paymentIntent.id,
      });
      return NextResponse.json({ received: true });
    }

    try {
      const supabase = createAdminClient();
      const { data: orderRow } = await supabase
        .from("orders")
        .select("created_at, status, customer_email, customer_name, address")
        .eq("id", orderId)
        .maybeSingle();

      if (
        orderRow?.status === "awaiting_payment" &&
        isOrderWithinWebhookGracePeriod(orderRow.created_at)
      ) {
        console.info(
          "[webhook/stripe] API tamamlaması bekleniyor, Stripe yeniden deneyecek:",
          { orderId, paymentIntentId: paymentIntent.id },
        );
        return NextResponse.json(
          { error: "Sipariş tamamlaması ertelendi." },
          { status: 503 },
        );
      }

      if (
        orderRow?.status === "paid" &&
        !hasPlaceholderCustomerData(orderRow)
      ) {
        console.info("[webhook/stripe] Sipariş zaten tamamlanmış, atlanıyor:", {
          orderId,
        });
        return NextResponse.json({ received: true });
      }
    } catch (deferError) {
      console.error("[webhook/stripe] Sipariş durumu okunamadı:", deferError);
    }

    try {
      await withCheckoutLock(paymentIntent.id, async () => {
        const result = await fulfillPaidOrder({
          orderId,
          paymentIntentId: paymentIntent.id,
          customer: {
            fullName: "",
            email: "",
            phone: "",
            city: "",
            district: "",
            streetAddress: "",
            postalCode: "",
          },
          authenticatedUserId: null,
          source: "webhook",
        });

        if ("error" in result) {
          if (result.status === 409 || result.status === 402) {
            console.info("[webhook/stripe] Sipariş tamamlama atlandı:", {
              orderId,
              paymentIntentId: paymentIntent.id,
              reason: result.error,
            });
            return { orderId, accessToken: "" };
          }

          throw new Error(result.error);
        }

        console.info("[webhook/stripe] Sipariş yedek tamamlama başarılı:", {
          orderId: result.orderId,
          paymentIntentId: paymentIntent.id,
        });

        return result;
      });
    } catch (error) {
      console.error("[webhook/stripe] Yedek sipariş tamamlama hatası:", {
        orderId,
        paymentIntentId: paymentIntent.id,
        error: error instanceof Error ? error.message : error,
      });
      return NextResponse.json(
        { error: "Sipariş tamamlanamadı." },
        { status: 500 },
      );
    }
  }

  return NextResponse.json({ received: true });
}
