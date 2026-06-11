import { NextResponse } from "next/server";
import {
  enforceRateLimit,
  getClientIp,
} from "@/app/api/_lib/rate-limit";

export async function enforceAdminApiRateLimit(
  request: Request,
): Promise<NextResponse | null> {
  return enforceRateLimit(`admin-api:${getClientIp(request)}`, 30, 60_000);
}
