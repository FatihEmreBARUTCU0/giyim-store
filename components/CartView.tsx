"use client";

import Image from "next/image";
import Link from "next/link";
import CouponInput from "@/components/CouponInput";
import { useCart } from "@/lib/CartContext";
import { useCoupon } from "@/lib/CouponContext";
import {
  calculateShipping,
  formatPrice,
  FREE_SHIPPING_THRESHOLD,
} from "@/lib/pricing";

export default function CartView() {
  const { items, totalPrice, removeFromCart, updateQuantity, isHydrated } =
    useCart();
  const { discount } = useCoupon();

  const subtotalAfterDiscount = Math.max(0, totalPrice - discount);
  const shipping = calculateShipping(subtotalAfterDiscount, items.length);
  const grandTotal = subtotalAfterDiscount + shipping;

  if (!isHydrated) {
    return (
      <div className="py-24 text-center">
        <p className="text-sm text-neutral-500">Yükleniyor...</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <p className="text-lg font-light text-black">Sepetiniz boş</p>
        <p className="mt-2 text-sm text-neutral-500">
          Koleksiyonumuzu keşfederek alışverişe başlayın.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block border border-black bg-black px-10 py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800"
        >
          Alışverişe Başla
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-3 lg:gap-16">
      <div className="lg:col-span-2">
        <div className="divide-y divide-neutral-200 border-y border-neutral-200">
          {items.map((item) => (
            <div
              key={`${item.id}-${item.size}`}
              className="flex gap-4 py-6 sm:gap-6"
            >
              <div className="relative h-28 w-24 shrink-0 overflow-hidden bg-neutral-100 sm:h-32 sm:w-28">
                {item.image_url ? (
                  <Image
                    src={item.image_url}
                    alt={item.name}
                    fill
                    className="object-cover"
                    sizes="112px"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-xs text-neutral-400">
                    Görsel yok
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-medium text-black">
                      {item.name}
                    </h2>
                    <p className="mt-1 text-xs text-neutral-500">
                      Beden: {item.size}
                    </p>
                    <p className="mt-2 text-sm font-semibold text-black">
                      {formatPrice(item.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id, item.size)}
                    className="text-xs text-neutral-400 underline transition-colors hover:text-black"
                  >
                    Sil
                  </button>
                </div>

                <div className="mt-4 inline-flex items-center border border-black">
                  <button
                    type="button"
                    onClick={() =>
                      updateQuantity(item.id, item.size, item.quantity - 1)
                    }
                    className="flex h-9 w-9 items-center justify-center text-base transition-colors hover:bg-neutral-50"
                    aria-label="Adedi azalt"
                  >
                    −
                  </button>
                  <span className="flex h-9 w-10 items-center justify-center border-x border-black text-sm font-medium">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.stock}
                    onClick={() =>
                      updateQuantity(item.id, item.size, item.quantity + 1)
                    }
                    className="flex h-9 w-9 items-center justify-center text-base transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
                    aria-label="Adedi artır"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="lg:col-span-1">
        <div className="border border-neutral-200 p-6">
          <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
            Sipariş Özeti
          </h2>

          <CouponInput />

          <dl className="mt-6 space-y-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-500">Ara Toplam</dt>
              <dd className="font-medium text-black">
                {formatPrice(totalPrice)}
              </dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-green-700">
                <dt>İndirim</dt>
                <dd className="font-medium">−{formatPrice(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-neutral-500">Kargo</dt>
              <dd className="font-medium text-black">
                {shipping === 0 ? "Ücretsiz" : formatPrice(shipping)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-neutral-200 pt-4 text-base">
              <dt className="font-medium text-black">Toplam</dt>
              <dd className="font-semibold text-black">
                {formatPrice(grandTotal)}
              </dd>
            </div>
          </dl>

          {subtotalAfterDiscount < FREE_SHIPPING_THRESHOLD && (
            <p className="mt-4 text-xs text-neutral-500">
              {formatPrice(FREE_SHIPPING_THRESHOLD - subtotalAfterDiscount)}{" "}
              daha harcayarak ücretsiz kargo kazanın.
            </p>
          )}

          <Link
            href="/odeme"
            className="mt-6 block w-full border border-black bg-black py-4 text-center text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800"
          >
            Ödemeye Geç
          </Link>
        </div>
      </div>
    </div>
  );
}
