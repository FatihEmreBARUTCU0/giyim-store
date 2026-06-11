import { SignJWT, jwtVerify } from "jose";
import { getJwtSecret } from "@/app/api/_lib/jwt";

const ORDER_VIEW_PURPOSE = "order_view";
const ORDER_VIEW_TTL = "15m";

export type OrderViewTokenPayload = {
  orderId: string;
  email: string;
  purpose: typeof ORDER_VIEW_PURPOSE;
};

export async function createOrderViewToken(
  orderId: string,
  email: string,
): Promise<string> {
  return new SignJWT({
    orderId,
    email: email.trim().toLowerCase(),
    purpose: ORDER_VIEW_PURPOSE,
  } satisfies OrderViewTokenPayload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(ORDER_VIEW_TTL)
    .sign(new TextEncoder().encode(getJwtSecret()));
}

export async function verifyOrderViewToken(
  token: string,
): Promise<OrderViewTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(getJwtSecret()),
    );

    if (
      payload.purpose !== ORDER_VIEW_PURPOSE ||
      typeof payload.orderId !== "string" ||
      typeof payload.email !== "string"
    ) {
      return null;
    }

    return {
      orderId: payload.orderId,
      email: payload.email,
      purpose: ORDER_VIEW_PURPOSE,
    };
  } catch {
    return null;
  }
}
