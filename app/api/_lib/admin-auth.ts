import { NextResponse } from "next/server";
import {
  getAdminTokenFromRequest,
  verifyAdminToken,
} from "@/app/api/_lib/jwt";

export function verifyAdminRequest(request: Request): boolean {
  const token = getAdminTokenFromRequest(request);
  if (!token) return false;
  return verifyAdminToken(token) !== null;
}

export function unauthorizedResponse() {
  return NextResponse.json({ error: "Yetkisiz erişim." }, { status: 401 });
}
