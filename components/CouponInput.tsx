"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthContext";
import { useCoupon } from "@/lib/CouponContext";
import { formatPrice } from "@/lib/pricing";

export default function CouponInput() {
  const { user } = useAuth();
  const { appliedCoupon, discount, applyCouponCode, removeCoupon } = useCoupon();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleApply(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const result = applyCouponCode(code);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setCode("");
  }

  return (
    <div className="mt-6 border-t border-neutral-200 pt-6">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
        Kupon Kodu
      </p>

      {appliedCoupon ? (
        <div className="mt-3 flex items-center justify-between border border-green-200 bg-green-50 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-green-800">
              {appliedCoupon.code}
            </p>
            <p className="text-xs text-green-700">{appliedCoupon.label}</p>
          </div>
          <button
            type="button"
            onClick={removeCoupon}
            className="text-xs text-green-800 underline"
          >
            Kaldır
          </button>
        </div>
      ) : (
        <form onSubmit={handleApply} className="mt-3 flex gap-2">
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Kupon kodu"
            className="flex-1 border border-neutral-300 px-3 py-2 text-sm uppercase outline-none focus:border-black"
          />
          <button
            type="submit"
            disabled={!code.trim()}
            className="border border-black px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] text-black hover:bg-neutral-50 disabled:opacity-40"
          >
            Uygula
          </button>
        </form>
      )}

      {error && (
        <p className="mt-2 text-xs text-red-600">{error}</p>
      )}

      {discount > 0 && (
        <p className="mt-2 text-xs text-green-700">
          İndirim: −{formatPrice(discount)}
        </p>
      )}

      <p className="mt-2 text-xs text-neutral-400">
        {user
          ? "Örnek: HOSGELDIN, ATELIER50"
          : "Kupon kullanmak için giriş yapmalısınız."}
      </p>
    </div>
  );
}
