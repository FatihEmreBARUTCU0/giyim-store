import { NextResponse } from "next/server";
import {
  unauthorizedResponse,
  verifyAdminRequest,
} from "@/app/api/_lib/admin-auth";
import { enforceAdminApiRateLimit } from "@/app/api/_lib/admin-rate-limit";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

export async function GET(request: Request) {
  if (!verifyAdminRequest(request)) {
    return unauthorizedResponse();
  }

  const rateLimited = await enforceAdminApiRateLimit(request);
  if (rateLimited) return rateLimited;

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const { data: categories, error } = await supabase
    .from("categories")
    .select("id, name, slug")
    .order("name");

  if (error) {
    return NextResponse.json(
      { error: "Kategoriler yüklenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ categories });
}
