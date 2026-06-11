import { jwtVerify } from "jose";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const ADMIN_TOKEN_COOKIE = "admin_token";

async function isValidAdminToken(token: string): Promise<boolean> {
  const secret = process.env.JWT_SECRET;
  if (!secret) return false;

  try {
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(secret),
    );
    return payload.role === "admin";
  } catch {
    return false;
  }
}

function clearAdminCookie(response: NextResponse) {
  response.cookies.set(ADMIN_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(ADMIN_TOKEN_COOKIE);
  const girisUrl = new URL("/giris", request.url);
  girisUrl.searchParams.set("redirect", request.nextUrl.pathname);

  if (!token?.value || !(await isValidAdminToken(token.value))) {
    const response = NextResponse.redirect(girisUrl);
    if (token?.value) {
      clearAdminCookie(response);
    }
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
