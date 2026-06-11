import type Stripe from "stripe";
import {
  isOrderFulfillmentComplete,
  loadStoredOrderItems,
  toKurus,
} from "@/app/api/_lib/order-items";
import { refundPaymentIntent } from "@/app/api/_lib/refund";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import { isValidUuid } from "@/app/api/_lib/validation";
import {
  decrementOrderStock,
  incrementOrderStock,
} from "@/app/api/_lib/stock";
import { createStripeClient } from "@/app/api/_lib/stripe";
import { recordCouponUsage } from "@/lib/coupon-usage";
import { sendOrderEmails } from "@/lib/email";
import { PLACEHOLDER_CHECKOUT_EMAIL } from "@/lib/order-lookup";

export type CustomerInput = {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  streetAddress: string;
  postalCode: string;
};

const WEBHOOK_GRACE_MS = 2 * 60 * 1000;

export type FulfillOrderParams = {
  orderId: string;
  paymentIntentId: string;
  customer: CustomerInput;
  accessToken?: string;
  authenticatedUserId: string | null;
  source: "api" | "webhook";
};

export type FulfillOrderResult =
  | { orderId: string; accessToken: string }
  | { error: string; status: number };

export function validateCustomer(customer: CustomerInput): string | null {
  if (!customer.fullName.trim()) return "Ad soyad zorunludur.";
  if (!customer.email.trim()) return "E-posta zorunludur.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
    return "Geçerli bir e-posta adresi girin.";
  }
  if (!customer.phone.trim()) return "Telefon zorunludur.";
  if (!/^(\+90|0)?[0-9]{10}$/.test(customer.phone.replace(/\s/g, ""))) {
    return "Geçerli bir telefon numarası girin.";
  }
  if (!customer.city.trim()) return "İl zorunludur.";
  if (!customer.district.trim()) return "İlçe zorunludur.";
  if (!customer.streetAddress.trim()) return "Açık adres zorunludur.";
  if (!customer.postalCode.trim()) return "Posta kodu zorunludur.";
  if (!/^[0-9]{5}$/.test(customer.postalCode)) {
    return "Posta kodu 5 haneli olmalıdır.";
  }
  return null;
}

export function buildCustomerFromPaymentIntent(
  paymentIntent: Stripe.PaymentIntent,
  orderEmail: string,
): CustomerInput {
  const paymentMethod =
    typeof paymentIntent.payment_method === "object"
      ? paymentIntent.payment_method
      : null;
  const billing = paymentMethod?.billing_details;
  const billingAddress = billing?.address;

  const stripeEmail =
    billing?.email?.trim() ||
    paymentIntent.receipt_email?.trim() ||
    "";

  const email =
    stripeEmail ||
    (orderEmail !== PLACEHOLDER_CHECKOUT_EMAIL ? orderEmail.trim() : "");

  const streetFromBilling = [billingAddress?.line1, billingAddress?.line2]
    .filter(Boolean)
    .join(", ")
    .trim();

  const postalCode = billingAddress?.postal_code?.trim() ?? "";
  const normalizedPostal = /^[0-9]{5}$/.test(postalCode) ? postalCode : "00000";

  return {
    fullName: billing?.name?.trim() || "Müşteri",
    email,
    phone: billing?.phone?.replace(/\s/g, "").trim() || "05000000000",
    city: billingAddress?.city?.trim() || "Belirtilmedi",
    district: billingAddress?.state?.trim() || "Belirtilmedi",
    streetAddress:
      streetFromBilling ||
      "Adres formdan iletilmedi — müşteri ile iletişime geçin",
    postalCode: normalizedPostal,
  };
}

export function hasPlaceholderCustomerData(order: {
  customer_email?: string | null;
  customer_name?: string | null;
  address?: string | null;
}): boolean {
  const email = order.customer_email?.trim() ?? "";
  if (!email || email === PLACEHOLDER_CHECKOUT_EMAIL) {
    return true;
  }

  const name = order.customer_name?.trim() ?? "";
  if (name === "Ödeme Bekleniyor" || name === "Müşteri") {
    try {
      const addr = JSON.parse(order.address ?? "{}") as {
        streetAddress?: string;
      };
      if (
        !addr.streetAddress?.trim() ||
        addr.streetAddress.includes("formdan iletilmedi")
      ) {
        return true;
      }
    } catch {
      return true;
    }
  }

  return false;
}

export function isOrderWithinWebhookGracePeriod(createdAt: string): boolean {
  const ageMs = Date.now() - new Date(createdAt).getTime();
  return ageMs < WEBHOOK_GRACE_MS;
}

function isAccessTokenValid(
  orderAccessToken: string | null,
  providedToken: string | undefined,
): boolean {
  return Boolean(
    providedToken?.trim() &&
      orderAccessToken &&
      providedToken.trim() === orderAccessToken,
  );
}

function mapOrderLookupError(error: {
  code?: string;
  message?: string;
}): FulfillOrderResult {
  if (error.code === "22P02") {
    return { error: "Geçersiz sipariş kimliği.", status: 400 };
  }

  console.error("[order-fulfillment] Sipariş sorgu hatası:", error);
  return { error: "Sipariş sorgulanamadı.", status: 500 };
}

export async function verifyOrderAccessForApi(
  orderId: string,
  accessToken: string,
): Promise<FulfillOrderResult> {
  if (!isValidUuid(orderId)) {
    return { error: "Geçersiz sipariş kimliği.", status: 400 };
  }

  if (!isValidUuid(accessToken)) {
    return { error: "Geçersiz erişim anahtarı.", status: 400 };
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return { error: "Sunucu yapılandırması eksik.", status: 500 };
  }

  try {
    const { data: order, error } = await supabase
      .from("orders")
      .select("id, access_token")
      .eq("id", orderId)
      .maybeSingle();

    if (error) {
      return mapOrderLookupError(error);
    }

    if (!order) {
      return { error: "Sipariş bulunamadı.", status: 404 };
    }

    if (!isAccessTokenValid(order.access_token, accessToken)) {
      return { error: "Sipariş doğrulanamadı.", status: 403 };
    }

    return {
      orderId: order.id,
      accessToken: order.access_token as string,
    };
  } catch (error) {
    console.error("[order-fulfillment] Beklenmeyen sipariş doğrulama hatası:", {
      orderId,
      error: error instanceof Error ? error.message : error,
    });
    return { error: "Sipariş doğrulanamadı.", status: 500 };
  }
}

async function patchPaidOrderCustomerDetails(
  supabase: ReturnType<typeof createAdminClient>,
  order: {
    id: string;
    access_token: string | null;
    total_amount: number | string;
    discount_amount?: number | string | null;
    coupon_code?: string | null;
  },
  params: FulfillOrderParams,
  paymentIntent: Stripe.PaymentIntent,
): Promise<FulfillOrderResult> {
  const customer = params.customer;
  const address = JSON.stringify({
    phone: customer.phone.trim(),
    city: customer.city.trim(),
    district: customer.district.trim(),
    streetAddress: customer.streetAddress.trim(),
    postalCode: customer.postalCode.trim(),
    payment_intent_id: paymentIntent.id,
    fulfilled_via: "api",
  });

  const { data: updatedOrder, error: updateError } = await supabase
    .from("orders")
    .update({
      customer_email: customer.email.trim(),
      customer_name: customer.fullName.trim(),
      address,
      payment_intent_id: paymentIntent.id,
      ...(params.authenticatedUserId
        ? { user_id: params.authenticatedUserId }
        : {}),
    })
    .eq("id", params.orderId)
    .eq("status", "paid")
    .select("id, access_token")
    .maybeSingle();

  if (updateError || !updatedOrder) {
    console.error("[order-fulfillment] Müşteri bilgileri güncellenemedi:", {
      orderId: params.orderId,
      updateError: updateError?.message,
    });
    return { error: "Sipariş güncellenemedi.", status: 500 };
  }

  const storedItems = await loadStoredOrderItems(params.orderId);
  if (storedItems.data) {
    const subtotal = storedItems.data.reduce(
      (sum, item) => sum + item.unit_price * item.quantity,
      0,
    );
    const discount = Number(order.discount_amount ?? 0);
    const shipping = Number(order.total_amount) - subtotal + discount;

    void sendOrderEmails({
      orderId: updatedOrder.id,
      customerName: customer.fullName.trim(),
      customerEmail: customer.email.trim(),
      customerPhone: customer.phone.trim(),
      city: customer.city.trim(),
      district: customer.district.trim(),
      streetAddress: customer.streetAddress.trim(),
      postalCode: customer.postalCode.trim(),
      items: storedItems.data.map((item) => ({
        name: item.size ? `${item.name} (${item.size})` : item.name,
        quantity: item.quantity,
        unit_price: item.unit_price,
      })),
      subtotal,
      shipping: Math.max(0, shipping),
      totalAmount: Number(order.total_amount),
    }).catch((err: unknown) => {
      console.error("[order-fulfillment] Mail gönderilemedi:", err);
    });
  }

  if (order.coupon_code && params.authenticatedUserId) {
    await recordCouponUsage(params.authenticatedUserId, order.coupon_code);
  }

  return {
    orderId: updatedOrder.id,
    accessToken: updatedOrder.access_token as string,
  };
}

export async function fulfillPaidOrder(
  params: FulfillOrderParams,
): Promise<FulfillOrderResult> {
  let stripe;
  try {
    stripe = createStripeClient();
  } catch {
    return { error: "Ödeme yapılandırması eksik.", status: 500 };
  }

  let paymentIntent: Stripe.PaymentIntent;
  try {
    paymentIntent = await stripe.paymentIntents.retrieve(params.paymentIntentId, {
      expand: ["payment_method"],
    });
  } catch (error) {
    console.error("[order-fulfillment] payment_intent retrieve hatası:", {
      paymentIntentId: params.paymentIntentId,
      source: params.source,
      error: error instanceof Error ? error.message : error,
    });
    return { error: "Ödeme doğrulanamadı.", status: 400 };
  }

  if (paymentIntent.metadata?.order_id !== params.orderId) {
    return { error: "Ödeme siparişle eşleşmiyor.", status: 400 };
  }

  if (paymentIntent.status !== "succeeded") {
    return { error: "Ödeme henüz tamamlanmadı.", status: 402 };
  }

  if (paymentIntent.currency !== "try") {
    return { error: "Geçersiz ödeme para birimi.", status: 400 };
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return { error: "Sunucu yapılandırması eksik.", status: 500 };
  }

  let order;
  try {
    const { data, error: orderError } = await supabase
      .from("orders")
      .select(
        "id, status, access_token, address, total_amount, discount_amount, coupon_code, customer_email",
      )
      .eq("id", params.orderId)
      .maybeSingle();

    if (orderError) {
      return mapOrderLookupError(orderError);
    }

    if (!data) {
      return { error: "Sipariş bulunamadı.", status: 404 };
    }

    order = data;
  } catch (error) {
    console.error("[order-fulfillment] Beklenmeyen sipariş yükleme hatası:", {
      orderId: params.orderId,
      error: error instanceof Error ? error.message : error,
    });
    return { error: "Sipariş sorgulanamadı.", status: 500 };
  }

  const alreadyComplete =
    isOrderFulfillmentComplete(order.address, params.paymentIntentId) ||
    (order.status !== "awaiting_payment" && order.status !== "cancelled");

  if (alreadyComplete) {
    if (
      params.source === "api" &&
      !isAccessTokenValid(order.access_token, params.accessToken)
    ) {
      return {
        error: "Sipariş doğrulanamadı.",
        status: 403,
      };
    }

    if (
      params.source === "api" &&
      hasPlaceholderCustomerData(order) &&
      !validateCustomer(params.customer)
    ) {
      return await patchPaidOrderCustomerDetails(
        supabase,
        order,
        params,
        paymentIntent,
      );
    }

    return {
      orderId: order.id,
      accessToken: order.access_token as string,
    };
  }

  if (params.source === "api") {
    if (!isAccessTokenValid(order.access_token, params.accessToken)) {
      return {
        error: "Sipariş doğrulanamadı.",
        status: 403,
      };
    }
  }

  if (order.status === "cancelled") {
    return { error: "Bu sipariş iptal edildi.", status: 409 };
  }

  if (order.status !== "awaiting_payment") {
    return { error: "Bu sipariş zaten işlendi.", status: 409 };
  }

  const expectedKurus = toKurus(Number(order.total_amount));
  if (paymentIntent.amount !== expectedKurus) {
    return {
      error: "Ödeme tutarı sipariş tutarıyla eşleşmiyor.",
      status: 400,
    };
  }

  const customer =
    params.source === "webhook"
      ? buildCustomerFromPaymentIntent(
          paymentIntent,
          String(order.customer_email ?? ""),
        )
      : params.customer;

  const storedItems = await loadStoredOrderItems(params.orderId);
  if (!storedItems.data) {
    return {
      error: storedItems.error ?? "Sipariş ürünleri doğrulanamadı.",
      status: storedItems.status ?? 400,
    };
  }

  const stockItems = storedItems.data.map((item) => ({
    product_id: item.product_id,
    quantity: item.quantity,
  }));

  const stockDecremented = await decrementOrderStock(supabase, stockItems);

  if (!stockDecremented) {
    const refund = await refundPaymentIntent(params.paymentIntentId);
    await supabase
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", params.orderId)
      .eq("status", "awaiting_payment");

    return {
      error: refund.ok
        ? "Stok yetersiz. Ödemeniz iade edildi."
        : "Stok yetersiz. Ödeme iadesi için destek ile iletişime geçin.",
      status: 409,
    };
  }

  const address = JSON.stringify({
    phone: customer.phone.trim(),
    city: customer.city.trim(),
    district: customer.district.trim(),
    streetAddress: customer.streetAddress.trim(),
    postalCode: customer.postalCode.trim(),
    payment_intent_id: params.paymentIntentId,
    fulfilled_via: params.source,
  });

  const subtotal = storedItems.data.reduce(
    (sum, item) => sum + item.unit_price * item.quantity,
    0,
  );
  const discount = Number(order.discount_amount ?? 0);
  const shipping = Number(order.total_amount) - subtotal + discount;

  const orderUpdate: Record<string, unknown> = {
    status: "paid",
    customer_email: customer.email.trim() || order.customer_email,
    customer_name: customer.fullName.trim(),
    address,
    payment_intent_id: params.paymentIntentId,
  };

  if (params.authenticatedUserId) {
    orderUpdate.user_id = params.authenticatedUserId;
  }

  const { data: updatedOrder, error: updateError } = await supabase
    .from("orders")
    .update(orderUpdate)
    .eq("id", params.orderId)
    .eq("status", "awaiting_payment")
    .select("id, access_token")
    .maybeSingle();

  if (updateError || !updatedOrder) {
    await incrementOrderStock(supabase, stockItems);
    console.error("[order-fulfillment] Sipariş güncellenemedi, stok geri alındı:", {
      orderId: params.orderId,
      paymentIntentId: params.paymentIntentId,
      source: params.source,
      updateError: updateError?.message,
    });
    return { error: "Sipariş güncellenemedi.", status: 500 };
  }

  if (params.authenticatedUserId && customer.email.trim()) {
    await supabase
      .from("orders")
      .update({ user_id: params.authenticatedUserId })
      .eq("customer_email", customer.email.trim())
      .is("user_id", null)
      .in("status", ["paid", "pending", "shipped", "delivered"]);
  }

  if (order.coupon_code && params.authenticatedUserId) {
    await recordCouponUsage(params.authenticatedUserId, order.coupon_code);
  }

  const customerEmail = customer.email.trim();
  const emailForNotification =
    customerEmail && customerEmail !== PLACEHOLDER_CHECKOUT_EMAIL
      ? customerEmail
      : "";

  void sendOrderEmails({
    orderId: updatedOrder.id,
    customerName: customer.fullName.trim(),
    customerEmail: emailForNotification,
    customerPhone: customer.phone.trim(),
    city: customer.city.trim(),
    district: customer.district.trim(),
    streetAddress: customer.streetAddress.trim(),
    postalCode: customer.postalCode.trim(),
    items: storedItems.data.map((item) => ({
      name: item.size ? `${item.name} (${item.size})` : item.name,
      quantity: item.quantity,
      unit_price: item.unit_price,
    })),
    subtotal,
    shipping: Math.max(0, shipping),
    totalAmount: Number(order.total_amount),
  }).catch((err: unknown) => {
    console.error("[order-fulfillment] Mail gönderilemedi:", err);
  });

  return {
    orderId: updatedOrder.id,
    accessToken: updatedOrder.access_token as string,
  };
}
