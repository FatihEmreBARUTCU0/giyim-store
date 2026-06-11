"use client";

import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import { useMemo } from "react";
import StripeCardForm from "@/components/StripeCardForm";

type CartItemPayload = {
  productId: string;
  quantity: number;
  size?: string;
};

type OrderMeta = {
  orderId: string;
  accessToken: string;
};

type CheckoutPaymentProps = {
  items: CartItemPayload[];
  couponCode?: string | null;
  onValidate: () => boolean;
  onOrderComplete: (
    paymentIntentId: string,
    orderMeta: OrderMeta,
  ) => Promise<void>;
  isSubmitting: boolean;
  submitError: string | null;
};

export default function CheckoutPayment({
  items,
  couponCode,
  onValidate,
  onOrderComplete,
  isSubmitting,
  submitError,
}: CheckoutPaymentProps) {
  const stripePromise = useMemo(() => {
    const publishableKey = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY;
    if (!publishableKey) return null;
    return loadStripe(publishableKey);
  }, []);

  if (!stripePromise) {
    return (
      <p className="text-sm text-red-600">
        Stripe yapılandırması eksik. NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
        tanımlayın.
      </p>
    );
  }

  return (
    <Elements stripe={stripePromise}>
      <StripeCardForm
        items={items}
        couponCode={couponCode}
        isSubmitting={isSubmitting}
        onValidate={onValidate}
        submitError={submitError}
        onOrderComplete={onOrderComplete}
      />
    </Elements>
  );
}
