"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/AuthContext";
import { authHeaders, getAccessToken } from "@/lib/api-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { formatPrice } from "@/lib/pricing";

import {
  ORDER_STATUS_COLORS,
  formatOrderStatus,
} from "@/lib/order-status";

type OrderItem = {
  id: string;
  quantity: number;
  unit_price: number;
  size: string | null;
  products: { name: string }[] | { name: string } | null;
};

function getProductName(item: OrderItem): string {
  if (Array.isArray(item.products)) {
    return item.products[0]?.name ?? "Ürün";
  }
  return item.products?.name ?? "Ürün";
}

function formatOrderItemLine(item: OrderItem): string {
  const name = getProductName(item);
  const base = `${name} × ${item.quantity}`;
  if (item.size?.trim()) {
    return `${base} — Beden: ${item.size.trim()}`;
  }
  return base;
}

type Order = {
  id: string;
  total_amount: number;
  discount_amount?: number;
  coupon_code?: string | null;
  status: string;
  created_at: string;
  order_items: OrderItem[];
};

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("tr-TR", { dateStyle: "long" }).format(
    new Date(dateString),
  );
}

function shortOrderId(id: string) {
  return id.replace(/-/g, "").slice(0, 8).toUpperCase();
}

export default function SiparislerimPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [orders, setOrders] = useState<Order[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    const token = await getAccessToken(supabase);
    if (!token) {
      setError("Oturum süresi dolmuş. Lütfen tekrar giriş yapın.");
      setIsFetching(false);
      return;
    }

    setIsFetching(true);
    setError(null);

    const response = await fetch("/api/siparislerim", {
      headers: authHeaders(token),
    });

    if (!response.ok) {
      setError("Siparişler yüklenemedi.");
      setIsFetching(false);
      return;
    }

    const data = (await response.json()) as { orders: Order[] };
    setOrders(data.orders);
    setIsFetching(false);
  }, [supabase]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(
        `/uye-girisi?redirect=${encodeURIComponent("/siparislerim")}`,
      );
      return;
    }
    void loadOrders();
  }, [user, isLoading, router, loadOrders]);

  if (isLoading || (isFetching && !error)) {
    return (
      <div className="flex min-h-full items-center justify-center bg-white">
        <p className="text-sm text-neutral-500">Yükleniyor...</p>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="min-h-full bg-white">
      <Navbar />
      <div className="mx-auto max-w-3xl px-6 py-12 lg:px-10">
        <div className="mb-8">
          <h1 className="text-2xl font-light tracking-tight text-black">
            Siparişlerim
          </h1>
          <p className="mt-1 text-sm text-neutral-500">
            {user.user_metadata?.full_name ?? user.email}
          </p>
        </div>

        {error && (
          <p className="mb-6 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {!isFetching && !error && orders.length === 0 ? (
          <div className="border border-neutral-200 px-8 py-16 text-center">
            <p className="text-neutral-500">Henüz siparişiniz bulunmuyor.</p>
            <Link
              href="/"
              className="mt-4 inline-block border border-black bg-black px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800"
            >
              Alışverişe Başla
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div key={order.id} className="border border-neutral-200">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 px-6 py-4">
                  <div>
                    <p className="font-mono text-sm font-medium text-black">
                      #{shortOrderId(order.id)}
                    </p>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {formatDate(order.created_at)}
                    </p>
                    {order.coupon_code && (
                      <p className="mt-1 text-xs text-green-700">
                        Kupon: {order.coupon_code}
                        {(order.discount_amount ?? 0) > 0 &&
                          ` (−${formatPrice(order.discount_amount!)})`}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <p className="text-sm font-medium text-black">
                      {formatPrice(order.total_amount)}
                    </p>
                    <span
                      className={`px-2.5 py-1 text-xs font-medium ${
                        ORDER_STATUS_COLORS[order.status] ??
                        "text-neutral-600 bg-neutral-100"
                      }`}
                    >
                      {formatOrderStatus(order.status)}
                    </span>
                  </div>
                </div>
                <div className="divide-y divide-neutral-100 px-6">
                  {order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-3"
                    >
                      <p className="text-sm text-neutral-700">
                        {formatOrderItemLine(item)}
                      </p>
                      <p className="text-sm text-black">
                        {formatPrice(item.unit_price * item.quantity)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
}
