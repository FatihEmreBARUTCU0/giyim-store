import { NextResponse } from "next/server";
import {
  unauthorizedResponse,
  verifyAdminRequest,
} from "@/app/api/_lib/admin-auth";

export async function GET(request: Request) {
  if (!verifyAdminRequest(request)) {
    return unauthorizedResponse();
  }

  return NextResponse.json({ authenticated: true });
}
