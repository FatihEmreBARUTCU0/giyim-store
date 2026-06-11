import { NextResponse } from "next/server";
import {
  unauthorizedResponse,
  verifyAdminRequest,
} from "@/app/api/_lib/admin-auth";
import { enforceAdminApiRateLimit } from "@/app/api/_lib/admin-rate-limit";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

const ALLOWED_STATUSES = ["pending", "paid", "shipped", "delivered"] as const;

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

  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, customer_name, customer_email, total_amount, status, created_at")
    .in("status", ["pending", "paid", "shipped", "delivered"])
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Siparişler yüklenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ orders: orders ?? [] });
}

export async function PATCH(request: Request) {
  if (!verifyAdminRequest(request)) {
    return unauthorizedResponse();
  }

  const rateLimited = await enforceAdminApiRateLimit(request);
  if (rateLimited) return rateLimited;

  let body: { orderId?: string; status?: string };

  try {
    body = (await request.json()) as { orderId?: string; status?: string };
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  if (!body.orderId?.trim()) {
    return NextResponse.json(
      { error: "Sipariş ID gerekli." },
      { status: 400 },
    );
  }

  if (
    !body.status ||
    !ALLOWED_STATUSES.includes(body.status as (typeof ALLOWED_STATUSES)[number])
  ) {
    return NextResponse.json({ error: "Geçersiz durum." }, { status: 400 });
  }

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const { error } = await supabase
    .from("orders")
    .update({ status: body.status })
    .eq("id", body.orderId);

  if (error) {
    return NextResponse.json(
      { error: "Durum güncellenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
