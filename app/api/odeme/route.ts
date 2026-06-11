import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import {
  type OrderItemInput,
  validateAndCalculateOrder,
} from "@/app/api/_lib/order-items";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { createStripeClient } from "@/app/api/_lib/stripe";

type PaymentRequestBody = {
  items: OrderItemInput[];
  couponCode?: string | null;
};

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rateLimit = await checkRateLimit(`odeme:${clientIp}`, 10, 60_000);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla istek. Lütfen biraz bekleyin." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds ?? 60),
        },
      },
    );
  }

  let body: PaymentRequestBody;

  try {
    body = (await request.json()) as PaymentRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Geçersiz istek gövdesi." },
      { status: 400 },
    );
  }

  const authUser = await getUserFromRequest(request);

  const calculation = await validateAndCalculateOrder(
    body.items ?? [],
    body.couponCode,
    authUser?.id ?? null,
  );

  if (!calculation.data) {
    return NextResponse.json(
      { error: calculation.error ?? "Sipariş doğrulanamadı." },
      { status: calculation.status ?? 400 },
    );
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch (err) {
    console.error("[odeme] Supabase client oluşturulamadı:", err);
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const accessToken = randomUUID();

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      total_amount: calculation.data.totalAmount,
      discount_amount: calculation.data.discount,
      coupon_code: body.couponCode?.trim().toUpperCase() || null,
      status: "awaiting_payment",
      customer_email: "beklemede@checkout.local",
      customer_name: "Ödeme Bekleniyor",
      address: JSON.stringify({}),
      access_token: accessToken,
    })
    .select("id")
    .single();

  if (orderError || !order) {
    console.error("[odeme] Sipariş insert hatası:", {
      message: orderError?.message,
      code: orderError?.code,
      details: orderError?.details,
      hint: orderError?.hint,
      order,
    });
    return NextResponse.json(
      { error: "Sipariş oluşturulamadı." },
      { status: 500 },
    );
  }

  const orderItemsWithOrderId = calculation.data.orderItems.map((item) => ({
    order_id: order.id,
    product_id: item.product_id,
    quantity: item.quantity,
    unit_price: item.unit_price,
    size: item.size,
  }));

  const { error: orderItemsError } = await supabase
    .from("order_items")
    .insert(orderItemsWithOrderId);

  if (orderItemsError) {
    console.error("[odeme] order_items insert hatası:", {
      message: orderItemsError.message,
      code: orderItemsError.code,
      details: orderItemsError.details,
      hint: orderItemsError.hint,
      orderId: order.id,
      items: orderItemsWithOrderId,
    });
    await supabase.from("orders").delete().eq("id", order.id);
    return NextResponse.json(
      { error: "Sipariş ürünleri kaydedilemedi." },
      { status: 500 },
    );
  }

  let stripe;
  try {
    stripe = createStripeClient();
  } catch (err) {
    console.error("[odeme] Stripe client oluşturulamadı:", err);
    await supabase.from("order_items").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    return NextResponse.json(
      { error: "Ödeme yapılandırması eksik." },
      { status: 500 },
    );
  }

  try {
    const paymentIntent = await stripe.paymentIntents.create({
      amount: calculation.data.totalAmountKurus,
      currency: "try",
      payment_method_types: ["card"],
      metadata: {
        order_id: order.id,
        item_count: String(body.items.length),
        subtotal_kurus: String(Math.round(calculation.data.subtotal * 100)),
        shipping_kurus: String(Math.round(calculation.data.shipping * 100)),
      },
    });

    if (!paymentIntent.client_secret) {
      console.error("[odeme] PaymentIntent client_secret yok:", {
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status,
        orderId: order.id,
      });
      await supabase.from("order_items").delete().eq("order_id", order.id);
      await supabase.from("orders").delete().eq("id", order.id);
      return NextResponse.json(
        { error: "Ödeme oturumu oluşturulamadı." },
        { status: 500 },
      );
    }

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      orderId: order.id,
      accessToken,
    });
  } catch (err) {
    console.error("[odeme] Stripe paymentIntents.create hatası:", {
      message: err instanceof Error ? err.message : err,
      stack: err instanceof Error ? err.stack : undefined,
      orderId: order.id,
      amount: calculation.data.totalAmountKurus,
    });
    await supabase.from("order_items").delete().eq("order_id", order.id);
    await supabase.from("orders").delete().eq("id", order.id);
    return NextResponse.json(
      { error: "Ödeme oturumu oluşturulamadı." },
      { status: 500 },
    );
  }
}
