import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import Navbar from "@/components/Navbar";
import OrderTrackForm from "@/components/OrderTrackForm";
import {
  CONFIRMED_ORDER_STATUSES,
  formatOrderStatus,
} from "@/lib/order-status";
import {
  PLACEHOLDER_CHECKOUT_EMAIL,
  formatShortOrderId,
} from "@/lib/order-lookup";
import { formatPrice } from "@/lib/pricing";

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { id } = await params;
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="min-h-full bg-white text-black">
        <Navbar />
        <main className="mx-auto max-w-lg px-6 py-24 text-center">
          <h1 className="text-2xl font-light">Erişim reddedildi</h1>
          <p className="mt-3 text-sm text-neutral-500">
            Bu siparişi görüntüleme yetkiniz yok.
          </p>
        </main>
      </div>
    );
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    notFound();
  }

  const { data: order, error } = await supabase
    .from("orders")
    .select(
      "id, total_amount, status, customer_name, customer_email, created_at, access_token",
    )
    .eq("id", id)
    .single();

  if (error || !order) {
    notFound();
  }

  if (!order.access_token || order.access_token !== token) {
    return (
      <div className="min-h-full bg-white text-black">
        <Navbar />
        <main className="mx-auto max-w-lg px-6 py-24 text-center">
          <h1 className="text-2xl font-light">Erişim reddedildi</h1>
          <p className="mt-3 text-sm text-neutral-500">
            Bu siparişi görüntüleme yetkiniz yok.
          </p>
        </main>
      </div>
    );
  }

  const isConfirmed = CONFIRMED_ORDER_STATUSES.includes(
    order.status as (typeof CONFIRMED_ORDER_STATUSES)[number],
  );

  if (!isConfirmed) {
    return (
      <div className="min-h-full bg-white text-black">
        <Navbar />
        <main className="mx-auto max-w-lg px-6 py-24 text-center">
          <h1 className="text-2xl font-light">Ödeme tamamlanmadı</h1>
          <p className="mt-3 text-sm text-neutral-500">
            Siparişiniz henüz ödenmedi. Durum:{" "}
            {formatOrderStatus(order.status)}
          </p>
          <Link
            href="/odeme"
            className="mt-8 inline-block border border-black bg-black px-10 py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800"
          >
            Ödemeye Dön
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />

      <main className="mx-auto max-w-lg px-6 py-16 text-center lg:px-10 lg:py-24">
        <h1 className="text-3xl font-light tracking-tight">
          Siparişiniz Alındı! 🎉
        </h1>
        <p className="mt-3 text-sm text-neutral-500">
          Teşekkür ederiz. Siparişiniz başarıyla oluşturuldu.
        </p>

        <div className="mt-10 border border-neutral-200 p-6 text-left">
          <dl className="space-y-4 text-sm">
            <div>
              <dt className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Sipariş Numarası
              </dt>
              <dd className="mt-1 font-mono text-lg font-medium">
                #{formatShortOrderId(order.id)}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500">Müşteri</dt>
              <dd className="font-medium">{order.customer_name}</dd>
            </div>
            <div>
              <dt className="text-neutral-500">Toplam Tutar</dt>
              <dd className="text-lg font-semibold">
                {formatPrice(order.total_amount)}
              </dd>
            </div>
            <div>
              <dt className="text-neutral-500">Durum</dt>
              <dd className="font-medium">{formatOrderStatus(order.status)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-10 border border-neutral-200 p-6 text-left">
          <h2 className="text-sm font-medium text-black">
            Siparişinizi takip edin
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Daha sonra sipariş numaranız ve e-posta adresinizle durumu
            sorgulayabilirsiniz.{" "}
            <Link
              href={`/siparis-sorgula/${order.id}?token=${encodeURIComponent(token)}`}
              className="text-black underline underline-offset-2"
            >
              Detaylı görünüm
            </Link>
          </p>
          <div className="mt-6">
            <OrderTrackForm
              defaultOrderNumber={formatShortOrderId(order.id)}
              defaultEmail={
                order.customer_email &&
                order.customer_email !== PLACEHOLDER_CHECKOUT_EMAIL &&
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(order.customer_email)
                  ? order.customer_email
                  : ""
              }
            />
          </div>
        </div>

        <Link
          href="/"
          className="mt-8 inline-block border border-black bg-black px-10 py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800"
        >
          Alışverişe Devam Et
        </Link>
      </main>
    </div>
  );
}
