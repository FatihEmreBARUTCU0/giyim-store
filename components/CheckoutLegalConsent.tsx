"use client";

import Link from "next/link";

type CheckoutLegalConsentProps = {
  acceptedDistanceSales: boolean;
  acceptedPreInfo: boolean;
  onDistanceSalesChange: (value: boolean) => void;
  onPreInfoChange: (value: boolean) => void;
  error?: string | null;
};

export default function CheckoutLegalConsent({
  acceptedDistanceSales,
  acceptedPreInfo,
  onDistanceSalesChange,
  onPreInfoChange,
  error,
}: CheckoutLegalConsentProps) {
  return (
    <section className="space-y-3 border border-neutral-200 bg-neutral-50 p-4">
      <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
        Yasal Onaylar
      </h2>

      <label className="flex items-start gap-3 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={acceptedDistanceSales}
          onChange={(e) => onDistanceSalesChange(e.target.checked)}
          className="mt-1"
        />
        <span>
          <Link
            href="/mesafeli-satis"
            target="_blank"
            className="text-black underline underline-offset-2"
          >
            Mesafeli Satış Sözleşmesi
          </Link>
          &apos;ni okudum ve kabul ediyorum.
        </span>
      </label>

      <label className="flex items-start gap-3 text-sm text-neutral-700">
        <input
          type="checkbox"
          checked={acceptedPreInfo}
          onChange={(e) => onPreInfoChange(e.target.checked)}
          className="mt-1"
        />
        <span>
          <Link
            href="/kvkk"
            target="_blank"
            className="text-black underline underline-offset-2"
          >
            Ön Bilgilendirme Formu ve KVKK Aydınlatma Metni
          </Link>
          &apos;ni okudum ve kabul ediyorum.
        </span>
      </label>

      {error && <p className="text-sm text-red-600">{error}</p>}
    </section>
  );
}
