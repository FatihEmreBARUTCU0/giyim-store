import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import {
  normalizeOrderNumberInput,
  orderNumberMatches,
} from "@/lib/order-lookup";
import { createOrderViewToken } from "@/lib/order-view-token";

type SorgulaBody = {
  orderNumber?: string;
  email?: string;
};

const GUEST_VISIBLE_STATUSES = ["paid", "pending", "shipped", "delivered"];

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rateLimit = await checkRateLimit(`siparis-sorgula:${clientIp}`, 10, 60_000);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla deneme. Lütfen biraz bekleyin." },
      { status: 429 },
    );
  }

  let body: SorgulaBody;
  try {
    body = (await request.json()) as SorgulaBody;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const orderNumber = body.orderNumber?.trim() ?? "";
  const email = body.email?.trim().toLowerCase() ?? "";

  if (!orderNumber) {
    return NextResponse.json(
      { error: "Sipariş numarası zorunludur." },
      { status: 400 },
    );
  }

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Geçerli bir e-posta adresi girin." },
      { status: 400 },
    );
  }

  const normalizedOrderNumber = normalizeOrderNumberInput(orderNumber);
  if (normalizedOrderNumber.length < 8) {
    return NextResponse.json(
      { error: "Geçerli bir sipariş numarası girin." },
      { status: 400 },
    );
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, customer_email, status")
    .ilike("customer_email", email)
    .in("status", GUEST_VISIBLE_STATUSES);

  if (error) {
    console.error("[siparis/sorgula] Sorgu hatası:", error);
    return NextResponse.json(
      { error: "Sipariş sorgulanamadı." },
      { status: 500 },
    );
  }

  const order = (orders ?? []).find(
    (row) =>
      row.customer_email?.toLowerCase() === email &&
      orderNumberMatches(row.id, normalizedOrderNumber),
  );

  if (!order) {
    return NextResponse.json(
      { error: "Sipariş bulunamadı veya e-posta adresi eşleşmiyor." },
      { status: 404 },
    );
  }

  let viewToken: string;
  try {
    viewToken = await createOrderViewToken(order.id, email);
  } catch (tokenError) {
    console.error("[siparis/sorgula] Görüntüleme token'ı oluşturulamadı:", tokenError);
    return NextResponse.json(
      { error: "Sipariş sorgulanamadı." },
      { status: 500 },
    );
  }

  return NextResponse.json({
    orderId: order.id,
    viewToken,
  });
}
