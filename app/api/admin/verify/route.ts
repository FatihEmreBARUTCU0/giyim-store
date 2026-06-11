import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";
import {
  getAdminCookieOptions,
  getAdminTokenCookieName,
  signAdminToken,
} from "@/app/api/_lib/jwt";

export async function POST(request: Request) {
  const clientIp = getClientIp(request);
  const rateLimit = await checkRateLimit(
    `admin-verify:${clientIp}`,
    5,
    15 * 60_000,
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla deneme. 15 dakika sonra tekrar deneyin." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimit.retryAfterSeconds ?? 900),
        },
      },
    );
  }

  const passwordHashB64 = process.env.ADMIN_PASSWORD_HASH_B64?.trim();

  if (!passwordHashB64) {
    return NextResponse.json(
      { error: "Admin yapılandırması eksik." },
      { status: 500 },
    );
  }

  const passwordHash = Buffer.from(passwordHashB64, "base64").toString("utf8");

  let body: { password?: string };

  try {
    body = (await request.json()) as { password?: string };
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  if (!body.password) {
    return NextResponse.json({ error: "Şifre gerekli." }, { status: 400 });
  }

  const isValid = await bcrypt.compare(body.password, passwordHash);

  if (!isValid) {
    return NextResponse.json({ error: "Şifre yanlış." }, { status: 401 });
  }

  let token: string;
  try {
    token = signAdminToken();
  } catch {
    return NextResponse.json(
      { error: "Oturum oluşturulamadı." },
      { status: 500 },
    );
  }

  const response = NextResponse.json({ success: true });
  response.cookies.set(getAdminTokenCookieName(), token, getAdminCookieOptions());
  return response;
}
