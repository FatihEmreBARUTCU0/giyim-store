import jwt from "jsonwebtoken";

const ADMIN_TOKEN_COOKIE = "admin_token";
const TOKEN_MAX_AGE_SECONDS = 8 * 60 * 60;

export type AdminTokenPayload = {
  role: "admin";
};

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET eksik.");
  }
  return secret;
}

export function signAdminToken(): string {
  return jwt.sign({ role: "admin" } satisfies AdminTokenPayload, getJwtSecret(), {
    expiresIn: TOKEN_MAX_AGE_SECONDS,
  });
}

export function verifyAdminToken(token: string): AdminTokenPayload | null {
  try {
    const payload = jwt.verify(token, getJwtSecret()) as AdminTokenPayload;
    if (payload.role !== "admin") return null;
    return payload;
  } catch {
    return null;
  }
}

export function getAdminTokenCookieName() {
  return ADMIN_TOKEN_COOKIE;
}

export function getAdminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: TOKEN_MAX_AGE_SECONDS,
  };
}

export function getAdminTokenFromRequest(request: Request): string | null {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return null;

  const cookies = cookieHeader.split(";").map((c) => c.trim());
  const tokenCookie = cookies.find((c) =>
    c.startsWith(`${ADMIN_TOKEN_COOKIE}=`),
  );

  if (!tokenCookie) return null;

  return decodeURIComponent(tokenCookie.slice(ADMIN_TOKEN_COOKIE.length + 1));
}
