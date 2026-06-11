import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/app/api/_lib/rate-limit";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(`addresses:${user.id}`, 20, 60_000);
  if (rateLimited) return rateLimited;

  const { id } = await context.params;

  let body: { isDefault?: boolean };
  try {
    body = (await request.json()) as { isDefault?: boolean };
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  if (!body.isDefault) {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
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

  const { data, error } = await supabase
    .from("user_addresses")
    .update({ is_default: true })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Adres güncellenemedi." }, { status: 404 });
  }

  return NextResponse.json({ address: data });
}

export async function DELETE(request: Request, context: RouteContext) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(`addresses:${user.id}`, 20, 60_000);
  if (rateLimited) return rateLimited;

  const { id } = await context.params;

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const { data, error } = await supabase
    .from("user_addresses")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) {
    console.error("[addresses] DELETE hatası:", error);
    return NextResponse.json({ error: "Adres silinemedi." }, { status: 500 });
  }

  if (!data?.length) {
    return NextResponse.json({ error: "Adres bulunamadı." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
