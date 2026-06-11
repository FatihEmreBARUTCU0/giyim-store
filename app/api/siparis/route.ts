import { NextResponse } from "next/server";
import { withCheckoutLock } from "@/app/api/_lib/checkout-lock";
import {
  fulfillPaidOrder,
  validateCustomer,
  verifyOrderAccessForApi,
  type CustomerInput,
} from "@/app/api/_lib/order-fulfillment";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { parseSiparisIdentifiers } from "@/app/api/_lib/validation";

type OrderRequestBody = {
  orderId: string;
  accessToken: string;
  customer: CustomerInput;
  paymentIntentId: string;
};

function isFulfillmentError(
  result: { orderId: string; accessToken: string } | { error: string; status: number },
): result is { error: string; status: number } {
  return "error" in result;
}

function resolveRouteError(error: unknown): { status: number; message: string } {
  if (
    error instanceof Error &&
    "status" in error &&
    typeof (error as Error & { status?: unknown }).status === "number"
  ) {
    return {
      status: (error as Error & { status: number }).status,
      message: error.message,
    };
  }

  if (error instanceof Error) {
    if (error.message.includes("devam ediyor")) {
      return { status: 409, message: error.message };
    }
    if (error.message.includes("kilitlenemedi")) {
      return { status: 409, message: error.message };
    }
  }

  console.error("[siparis] Beklenmeyen hata:", error);
  return { status: 500, message: "Sipariş kaydedilemedi." };
}

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rateLimit = await checkRateLimit(`siparis:${clientIp}`, 10, 60_000);

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla istek. Lütfen biraz bekleyin." },
      { status: 429 },
    );
  }

  let body: OrderRequestBody;

  try {
    body = (await request.json()) as OrderRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Geçersiz istek gövdesi." },
      { status: 400 },
    );
  }

  const identifiers = parseSiparisIdentifiers(body);
  if ("error" in identifiers) {
    return NextResponse.json({ error: identifiers.error }, { status: 400 });
  }

  const customerError = validateCustomer(body.customer ?? ({} as CustomerInput));
  if (customerError) {
    return NextResponse.json({ error: customerError }, { status: 400 });
  }

  const accessCheck = await verifyOrderAccessForApi(
    identifiers.orderId,
    identifiers.accessToken,
  );
  if (isFulfillmentError(accessCheck)) {
    return NextResponse.json(
      { error: accessCheck.error },
      { status: accessCheck.status },
    );
  }

  let authUser;
  try {
    authUser = await getUserFromRequest(request);
  } catch (error) {
    console.error("[siparis] Kimlik doğrulama hatası:", error);
    return NextResponse.json(
      { error: "Kimlik doğrulanamadı." },
      { status: 401 },
    );
  }

  try {
    const result = await withCheckoutLock(identifiers.paymentIntentId, async () => {
      const processed = await fulfillPaidOrder({
        orderId: identifiers.orderId,
        paymentIntentId: identifiers.paymentIntentId,
        accessToken: identifiers.accessToken,
        customer: body.customer,
        authenticatedUserId: authUser?.id ?? null,
        source: "api",
      });

      if (isFulfillmentError(processed)) {
        throw Object.assign(new Error(processed.error), {
          status: processed.status,
        });
      }

      return {
        orderId: processed.orderId,
        accessToken: processed.accessToken,
      };
    });

    return NextResponse.json({
      orderId: result.orderId,
      accessToken: result.accessToken,
    });
  } catch (error) {
    const { status, message } = resolveRouteError(error);

    if (status === 409) {
      console.error("[siparis] 409 Conflict:", {
        orderId: identifiers.orderId,
        paymentIntentId: identifiers.paymentIntentId,
        error: message,
      });
    }

    return NextResponse.json({ error: message }, { status });
  }
}
