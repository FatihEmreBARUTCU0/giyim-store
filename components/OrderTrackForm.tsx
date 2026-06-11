"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatShortOrderId } from "@/lib/order-lookup";

type OrderTrackFormProps = {
  defaultOrderNumber?: string;
  defaultEmail?: string;
};

export default function OrderTrackForm({
  defaultOrderNumber = "",
  defaultEmail = "",
}: OrderTrackFormProps) {
  const router = useRouter();
  const [orderNumber, setOrderNumber] = useState(defaultOrderNumber);
  const [email, setEmail] = useState(defaultEmail);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/siparis/sorgula", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderNumber: orderNumber.trim(),
          email: email.trim().toLowerCase(),
        }),
      });

      const data = (await response.json()) as {
        orderId?: string;
        viewToken?: string;
        error?: string;
      };

      if (!response.ok || !data.orderId || !data.viewToken) {
        setError(
          data.error ?? "Sipariş bulunamadı veya e-posta adresi eşleşmiyor.",
        );
        return;
      }

      router.push(
        `/siparis-sorgula/${data.orderId}?token=${encodeURIComponent(data.viewToken)}`,
      );
    } catch {
      setError("Sipariş sorgulanamadı. Lütfen tekrar deneyin.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 text-left">
      <div>
        <label htmlFor="track-order-number" className="text-xs text-neutral-500">
          Sipariş Numarası
        </label>
        <input
          id="track-order-number"
          type="text"
          value={orderNumber}
          onChange={(e) => setOrderNumber(e.target.value)}
          placeholder={formatShortOrderId("00000000-0000-0000-0000-000000000000")}
          required
          className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
        />
        <p className="mt-1 text-xs text-neutral-400">
          Onay e-postanızdaki 8 haneli numarayı girin.
        </p>
      </div>

      <div>
        <label htmlFor="track-email" className="text-xs text-neutral-500">
          E-posta
        </label>
        <input
          id="track-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
          className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
        />
      </div>

      {error && (
        <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isLoading}
        className="w-full border border-black bg-black py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"
      >
        {isLoading ? "Sorgulanıyor..." : "Siparişi Sorgula"}
      </button>
    </form>
  );
}
