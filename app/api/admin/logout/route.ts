import { NextResponse } from "next/server";
import { getAdminTokenCookieName } from "@/app/api/_lib/jwt";

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(getAdminTokenCookieName(), "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
