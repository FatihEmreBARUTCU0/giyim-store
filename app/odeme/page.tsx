"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import CheckoutLegalConsent from "@/components/CheckoutLegalConsent";
import CheckoutPayment from "@/components/CheckoutPayment";
import CouponInput from "@/components/CouponInput";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import SavedAddressPicker from "@/components/SavedAddressPicker";
import { useAuth } from "@/lib/AuthContext";
import { authHeaders, getAccessToken } from "@/lib/api-auth";
import { useCart } from "@/lib/CartContext";
import { useCoupon } from "@/lib/CouponContext";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import {
  calculateShipping,
  formatPrice,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/pricing";

type FormData = {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  streetAddress: string;
  postalCode: string;
};

type FormErrors = Partial<Record<keyof FormData, string>>;

const initialFormData: FormData = {
  fullName: "",
  email: "",
  phone: "",
  city: "",
  district: "",
  streetAddress: "",
  postalCode: "",
};

function validateForm(data: FormData): FormErrors {
  const errors: FormErrors = {};

  if (!data.fullName.trim()) {
    errors.fullName = "Ad soyad zorunludur.";
  }

  if (!data.email.trim()) {
    errors.email = "E-posta zorunludur.";
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = "Geçerli bir e-posta adresi girin.";
  }

  if (!data.phone.trim()) {
    errors.phone = "Telefon zorunludur.";
  } else if (!/^(\+90|0)?[0-9]{10}$/.test(data.phone.replace(/\s/g, ""))) {
    errors.phone = "Geçerli bir telefon numarası girin.";
  }

  if (!data.city.trim()) {
    errors.city = "İl zorunludur.";
  }

  if (!data.district.trim()) {
    errors.district = "İlçe zorunludur.";
  }

  if (!data.streetAddress.trim()) {
    errors.streetAddress = "Açık adres zorunludur.";
  }

  if (!data.postalCode.trim()) {
    errors.postalCode = "Posta kodu zorunludur.";
  } else if (!/^[0-9]{5}$/.test(data.postalCode)) {
    errors.postalCode = "Posta kodu 5 haneli olmalıdır.";
  }

  return errors;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { items, totalPrice, clearCart, isHydrated } = useCart();
  const { appliedCoupon, discount, removeCoupon } = useCoupon();
  const { user } = useAuth();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [acceptedDistanceSales, setAcceptedDistanceSales] = useState(false);
  const [acceptedPreInfo, setAcceptedPreInfo] = useState(false);
  const [legalError, setLegalError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        email: user.email ?? prev.email,
        fullName:
          (user.user_metadata?.full_name as string | undefined)?.trim() ||
          prev.fullName,
      }));
    }
  }, [user]);

  const handleAddressSelect = useCallback((data: Partial<FormData>) => {
    setFormData((prev) => ({ ...prev, ...data }));
    setErrors({});
  }, []);

  const subtotalAfterDiscount = Math.max(0, totalPrice - discount);
  const shipping = calculateShipping(subtotalAfterDiscount, items.length);
  const grandTotal = subtotalAfterDiscount + shipping;

  const cartItems = useMemo(
    () =>
      items.map((item) => ({
        productId: item.id,
        quantity: item.quantity,
        size: item.size,
      })),
    [items],
  );

  function handleChange(field: keyof FormData, value: string) {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  }

  function validateCustomerForm() {
    setSubmitError(null);
    setLegalError(null);
    const validationErrors = validateForm(formData);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError("Lütfen tüm zorunlu alanları doldurun.");
      document
        .querySelector("[data-checkout-error]")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    if (!acceptedDistanceSales || !acceptedPreInfo) {
      setLegalError("Devam etmek için yasal onayları kabul etmelisiniz.");
      return false;
    }
    return true;
  }

  async function completeOrder(
    paymentIntentId: string,
    orderMeta: { orderId: string; accessToken: string },
  ) {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const token = user ? await getAccessToken(supabase) : null;

      const response = await fetch("/api/siparis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? authHeaders(token) : {}),
        },
        body: JSON.stringify({
          orderId: orderMeta.orderId,
          accessToken: orderMeta.accessToken,
          paymentIntentId,
          customer: {
            fullName: formData.fullName.trim(),
            email: formData.email.trim(),
            phone: formData.phone.trim(),
            city: formData.city.trim(),
            district: formData.district.trim(),
            streetAddress: formData.streetAddress.trim(),
            postalCode: formData.postalCode.trim(),
          },
        }),
      });

      const data = (await response.json()) as {
        orderId?: string;
        accessToken?: string;
        error?: string;
      };

      if (!response.ok || !data.orderId || !data.accessToken) {
        setSubmitError(
          data.error ?? "Sipariş kaydedilemedi. Lütfen tekrar deneyin.",
        );
        setIsSubmitting(false);
        throw new Error("Sipariş kaydedilemedi.");
      }

      clearCart();
      removeCoupon();
      router.push(
        `/siparis-onay/${data.orderId}?token=${encodeURIComponent(data.accessToken)}`,
      );
    } catch (error) {
      if (error instanceof Error && error.message === "Sipariş kaydedilemedi.") {
        throw error;
      }
      setSubmitError("Sipariş kaydedilemedi. Lütfen tekrar deneyin.");
      setIsSubmitting(false);
      throw error;
    }
  }

  if (!isHydrated) {
    return (
      <div className="flex min-h-full items-center justify-center bg-white">
        <p className="text-sm text-neutral-500">Yükleniyor...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="min-h-full bg-white text-black">
        <Navbar />
        <main className="mx-auto max-w-7xl px-6 py-24 text-center lg:px-10">
          <p className="text-lg font-light">Sepetiniz boş</p>
          <p className="mt-2 text-sm text-neutral-500">
            Ödeme yapabilmek için sepetinize ürün ekleyin.
          </p>
          <Link
            href="/"
            className="mt-8 inline-block border border-black bg-black px-10 py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800"
          >
            Alışverişe Başla
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10 lg:py-16">
        <Link
          href="/sepet"
          className="inline-flex items-center gap-2 text-sm text-neutral-500 transition-colors hover:text-black"
        >
          ← Sepete Dön
        </Link>

        <h1 className="mt-8 text-3xl font-light tracking-tight">Ödeme</h1>

        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-3 lg:gap-16">
          <div className="space-y-8 lg:col-span-2 lg:col-start-1 lg:row-start-1">
            <section>
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Müşteri Bilgileri
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="fullName" className="text-xs text-neutral-500">
                    Ad Soyad
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={formData.fullName}
                    onChange={(e) => handleChange("fullName", e.target.value)}
                    className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="email" className="text-xs text-neutral-500">
                    E-posta
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-red-600">{errors.email}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="text-xs text-neutral-500">
                    Telefon
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    placeholder="05XX XXX XX XX"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-red-600">{errors.phone}</p>
                  )}
                </div>
              </div>
            </section>

            <section>
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Teslimat Adresi
              </h2>
              <div className="mt-6">
                <SavedAddressPicker onSelect={handleAddressSelect} />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="city" className="text-xs text-neutral-500">
                    İl
                  </label>
                  <input
                    id="city"
                    type="text"
                    value={formData.city}
                    onChange={(e) => handleChange("city", e.target.value)}
                    className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.city && (
                    <p className="mt-1 text-xs text-red-600">{errors.city}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="district" className="text-xs text-neutral-500">
                    İlçe
                  </label>
                  <input
                    id="district"
                    type="text"
                    value={formData.district}
                    onChange={(e) => handleChange("district", e.target.value)}
                    className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.district && (
                    <p className="mt-1 text-xs text-red-600">{errors.district}</p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="streetAddress"
                    className="text-xs text-neutral-500"
                  >
                    Açık Adres
                  </label>
                  <textarea
                    id="streetAddress"
                    rows={3}
                    value={formData.streetAddress}
                    onChange={(e) =>
                      handleChange("streetAddress", e.target.value)
                    }
                    className="mt-1 w-full resize-none border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.streetAddress && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.streetAddress}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="postalCode" className="text-xs text-neutral-500">
                    Posta Kodu
                  </label>
                  <input
                    id="postalCode"
                    type="text"
                    inputMode="numeric"
                    maxLength={5}
                    value={formData.postalCode}
                    onChange={(e) => handleChange("postalCode", e.target.value)}
                    className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none transition-colors focus:border-black"
                  />
                  {errors.postalCode && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.postalCode}
                    </p>
                  )}
                </div>
              </div>
            </section>

            <CheckoutLegalConsent
              acceptedDistanceSales={acceptedDistanceSales}
              acceptedPreInfo={acceptedPreInfo}
              onDistanceSalesChange={setAcceptedDistanceSales}
              onPreInfoChange={setAcceptedPreInfo}
              error={legalError}
            />

            <CheckoutPayment
              items={cartItems}
              couponCode={appliedCoupon?.code ?? null}
              onValidate={validateCustomerForm}
              onOrderComplete={completeOrder}
              isSubmitting={isSubmitting}
              submitError={submitError}
            />
          </div>

          <aside className="relative z-10 lg:col-span-1 lg:col-start-3 lg:row-start-1">
            <div className="border border-neutral-200 p-6 lg:sticky lg:top-24">
              <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Sipariş Özeti
              </h2>

              <ul className="mt-6 divide-y divide-neutral-200">
                {items.map((item) => (
                  <li
                    key={`${item.id}-${item.size}`}
                    className="flex gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="relative h-16 w-14 shrink-0 overflow-hidden bg-neutral-100">
                      {item.image_url ? (
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-neutral-400">
                          Görsel yok
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{item.name}</p>
                      <p className="mt-0.5 text-xs text-neutral-500">
                        Beden: {item.size} · Adet: {item.quantity}
                      </p>
                      <p className="mt-1 text-sm font-semibold">
                        {formatPrice(item.price * item.quantity)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              <CouponInput />

              <dl className="mt-6 space-y-4 border-t border-neutral-200 pt-6 text-sm">
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Ara Toplam</dt>
                  <dd className="font-medium">{formatPrice(totalPrice)}</dd>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-700">
                    <dt>İndirim</dt>
                    <dd className="font-medium">−{formatPrice(discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between">
                  <dt className="text-neutral-500">Kargo</dt>
                  <dd className="font-medium">
                    {shipping === 0 ? "Ücretsiz" : formatPrice(shipping)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-neutral-200 pt-4 text-base">
                  <dt className="font-medium">Genel Toplam</dt>
                  <dd className="font-semibold">{formatPrice(grandTotal)}</dd>
                </div>
              </dl>

              {subtotalAfterDiscount < FREE_SHIPPING_THRESHOLD && (
                <p className="mt-4 text-xs text-neutral-500">
                  {formatPrice(FREE_SHIPPING_THRESHOLD - subtotalAfterDiscount)}{" "}
                  daha harcayarak ücretsiz kargo kazanın.
                </p>
              )}
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
