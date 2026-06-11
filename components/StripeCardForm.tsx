"use client";

import { CardElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { useRef, useState } from "react";

const cardElementOptions = {
  style: {
    base: {
      fontSize: "14px",
      color: "#0a0a0a",
      "::placeholder": {
        color: "#a3a3a3",
      },
    },
    invalid: {
      color: "#dc2626",
    },
  },
};

type CartItemPayload = {
  productId: string;
  quantity: number;
  size?: string;
};

type OrderMeta = {
  orderId: string;
  accessToken: string;
};

type PaymentSession = OrderMeta & {
  clientSecret: string;
};

type StripeCardFormProps = {
  items: CartItemPayload[];
  couponCode?: string | null;
  isSubmitting: boolean;
  onValidate: () => boolean;
  onOrderComplete: (
    paymentIntentId: string,
    orderMeta: OrderMeta,
  ) => Promise<void>;
  submitError: string | null;
};

export default function StripeCardForm({
  items,
  couponCode,
  isSubmitting,
  onValidate,
  onOrderComplete,
  submitError,
}: StripeCardFormProps) {
  const stripe = useStripe();
  const elements = useElements();
  const [cardError, setCardError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const paymentSessionRef = useRef<PaymentSession | null>(null);
  const succeededPaymentIntentRef = useRef<string | null>(null);

  async function createPaymentSession(): Promise<PaymentSession | null> {
    const paymentResponse = await fetch("/api/odeme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, couponCode: couponCode ?? null }),
    });

    const paymentData = (await paymentResponse.json()) as {
      clientSecret?: string;
      orderId?: string;
      accessToken?: string;
      error?: string;
    };

    if (
      !paymentResponse.ok ||
      !paymentData.clientSecret ||
      !paymentData.orderId ||
      !paymentData.accessToken
    ) {
      setCardError(
        paymentData.error ??
          "Ödeme oturumu oluşturulamadı. Lütfen tekrar deneyin.",
      );
      return null;
    }

    const session: PaymentSession = {
      clientSecret: paymentData.clientSecret,
      orderId: paymentData.orderId,
      accessToken: paymentData.accessToken,
    };

    paymentSessionRef.current = session;
    return session;
  }

  async function handlePayment() {
    if (!onValidate()) {
      return;
    }

    if (!stripe || !elements) {
      setCardError("Ödeme sistemi henüz hazır değil.");
      return;
    }

    setCardError(null);
    setIsProcessing(true);

    try {
      if (succeededPaymentIntentRef.current && paymentSessionRef.current) {
        try {
          await onOrderComplete(
            succeededPaymentIntentRef.current,
            paymentSessionRef.current,
          );
        } catch {
          setCardError("Sipariş kaydedilemedi. Lütfen tekrar deneyin.");
          setIsProcessing(false);
        }
        return;
      }

      const session =
        paymentSessionRef.current ?? (await createPaymentSession());

      if (!session) {
        setIsProcessing(false);
        return;
      }

      const cardElement = elements.getElement(CardElement);
      if (!cardElement) {
        setCardError("Kart bilgileri yüklenemedi.");
        setIsProcessing(false);
        return;
      }

      const { error, paymentIntent } = await stripe.confirmCardPayment(
        session.clientSecret,
        {
          payment_method: {
            card: cardElement,
          },
        },
      );

      if (error) {
        setCardError(error.message ?? "Ödeme başarısız oldu.");
        setIsProcessing(false);
        return;
      }

      if (!paymentIntent || paymentIntent.status !== "succeeded") {
        setCardError("Ödeme tamamlanamadı.");
        setIsProcessing(false);
        return;
      }

      succeededPaymentIntentRef.current = paymentIntent.id;

      try {
        await onOrderComplete(paymentIntent.id, session);
      } catch {
        setCardError(
          "Ödeme alındı fakat sipariş kaydedilemedi. Lütfen tekrar deneyin; çift ödeme yapılmaz.",
        );
        setIsProcessing(false);
      }
    } catch {
      setCardError("Ödeme işlenemedi. Lütfen tekrar deneyin.");
      setIsProcessing(false);
    }
  }

  const busy = isSubmitting || isProcessing;

  return (
    <section>
      <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
        Kart Bilgileri
      </h2>
      <div className="mt-4 border border-neutral-300 px-4 py-3">
        <CardElement options={cardElementOptions} />
      </div>
      <p className="mt-2 text-xs text-neutral-400">
        Test kartı: 4242 4242 4242 4242 · Gelecek bir tarih · Herhangi bir CVC
      </p>
      {(cardError || submitError) && (
        <p data-checkout-error className="mt-4 text-sm text-red-600">
          {cardError ?? submitError}
        </p>
      )}

      <button
        type="button"
        disabled={busy || !stripe}
        onClick={() => void handlePayment()}
        className="mt-6 w-full cursor-pointer select-none border border-black bg-black py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "İşleniyor..." : "Ödemeyi Tamamla"}
      </button>
    </section>
  );
}
