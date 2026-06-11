import Link from "next/link";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import {
  ORDER_STATUS_COLORS,
  formatOrderStatus,
} from "@/lib/order-status";
import {
  formatOrderItemLine,
  formatShortOrderId,
  parseOrderAddress,
} from "@/lib/order-lookup";
import { formatPrice } from "@/lib/pricing";
import { verifyOrderViewToken } from "@/lib/order-view-token";

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat("tr-TR", {
    dateStyle: "long",
    timeStyle: "short",
  }).format(new Date(dateString));
}

export default async function SiparisSorgulaPage({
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
            Bu siparişi görüntülemek için geçerli bir bağlantı gerekir.
          </p>
          <Link
            href="/"
            className="mt-8 inline-block text-xs uppercase tracking-[0.15em] text-black underline underline-offset-4"
          >
            Ana sayfaya dön
          </Link>
        </main>
        <Footer />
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
      "id, total_amount, discount_amount, coupon_code, status, customer_name, customer_email, address, created_at, access_token, order_items(id, quantity, unit_price, size, products(name))",
    )
    .eq("id", id)
    .single();

  if (error || !order) {
    notFound();
  }

  const viewPayload = await verifyOrderViewToken(token);
  const viewTokenValid =
    viewPayload !== null &&
    viewPayload.orderId === order.id &&
    order.customer_email?.toLowerCase() === viewPayload.email;

  const legacyAccessTokenValid =
    Boolean(order.access_token) && order.access_token === token;

  if (!viewTokenValid && !legacyAccessTokenValid) {
    return (
      <div className="min-h-full bg-white text-black">
        <Navbar />
        <main className="mx-auto max-w-lg px-6 py-24 text-center">
          <h1 className="text-2xl font-light">Erişim reddedildi</h1>
          <p className="mt-3 text-sm text-neutral-500">
            Bu siparişi görüntüleme yetkiniz yok veya bağlantının süresi dolmuş.
          </p>
          <Link
            href="/"
            className="mt-8 inline-block text-xs uppercase tracking-[0.15em] text-black underline underline-offset-4"
          >
            Ana sayfaya dön
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const address = parseOrderAddress(order.address);
  const items = (order.order_items ?? []) as Array<{
    id: string;
    quantity: number;
    unit_price: number;
    size: string | null;
    products: { name: string }[] | { name: string } | null;
  }>;

  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />

      <main className="mx-auto max-w-2xl px-6 py-12 lg:px-10 lg:py-16">
        <div className="mb-8">
          <h1 className="text-2xl font-light tracking-tight">Sipariş Detayı</h1>
          <p className="mt-2 text-sm text-neutral-500">
            Siparişinizin güncel durumunu buradan takip edebilirsiniz.
          </p>
        </div>

        <div className="border border-neutral-200">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-100 px-6 py-4">
            <div>
              <p className="font-mono text-sm font-medium">
                #{formatShortOrderId(order.id)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {formatDate(order.created_at)}
              </p>
            </div>
            <span
              className={`px-2.5 py-1 text-xs font-medium ${
                ORDER_STATUS_COLORS[order.status] ??
                "text-neutral-600 bg-neutral-100"
              }`}
            >
              {formatOrderStatus(order.status)}
            </span>
          </div>

          <div className="space-y-6 px-6 py-6 text-sm">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Müşteri
              </p>
              <p className="mt-1 font-medium">{order.customer_name}</p>
              <p className="mt-0.5 text-neutral-500">{order.customer_email}</p>
            </div>

            {address?.streetAddress && (
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                  Teslimat Adresi
                </p>
                <p className="mt-1 text-neutral-700">
                  {address.streetAddress}
                  <br />
                  {address.district}/{address.city} {address.postalCode}
                  {address.phone && (
                    <>
                      <br />
                      Tel: {address.phone}
                    </>
                  )}
                </p>
              </div>
            )}

            <div>
              <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
                Ürünler
              </p>
              <ul className="mt-3 divide-y divide-neutral-100">
                {items.map((item) => {
                  const productName = Array.isArray(item.products)
                    ? item.products[0]?.name
                    : item.products?.name;
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                    >
                      <p className="text-neutral-700">
                        {formatOrderItemLine(
                          productName ?? "Ürün",
                          item.quantity,
                          item.size,
                        )}
                      </p>
                      <p className="font-medium">
                        {formatPrice(item.unit_price * item.quantity)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>

            <dl className="space-y-2 border-t border-neutral-100 pt-4">
              {order.coupon_code && (
                <div className="flex justify-between text-green-700">
                  <dt>Kupon ({order.coupon_code})</dt>
                  <dd>
                    {(order.discount_amount ?? 0) > 0
                      ? `−${formatPrice(order.discount_amount!)}`
                      : "—"}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold">
                <dt>Toplam</dt>
                <dd>{formatPrice(order.total_amount)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-block border border-black bg-black px-8 py-3 text-center text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800"
          >
            Alışverişe Devam Et
          </Link>
          <Link
            href="/uye-girisi"
            className="inline-block border border-neutral-300 px-8 py-3 text-center text-xs font-medium uppercase tracking-[0.15em] text-black hover:border-black"
          >
            Üye Girişi
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
