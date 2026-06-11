import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/app/api/_lib/rate-limit";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

type AddressBody = {
  label?: string;
  fullName?: string;
  phone?: string;
  city?: string;
  district?: string;
  streetAddress?: string;
  postalCode?: string;
  isDefault?: boolean;
};

function validateAddressBody(body: AddressBody): string | null {
  if (!body.label?.trim()) return "Adres başlığı zorunludur.";
  if (!body.fullName?.trim()) return "Ad soyad zorunludur.";
  if (!body.phone?.trim()) return "Telefon zorunludur.";
  if (!/^(\+90|0)?[0-9]{10}$/.test(body.phone.replace(/\s/g, ""))) {
    return "Geçerli bir telefon numarası girin.";
  }
  if (!body.city?.trim()) return "İl zorunludur.";
  if (!body.district?.trim()) return "İlçe zorunludur.";
  if (!body.streetAddress?.trim()) return "Açık adres zorunludur.";
  if (!body.postalCode?.trim()) return "Posta kodu zorunludur.";
  if (!/^[0-9]{5}$/.test(body.postalCode)) {
    return "Posta kodu 5 haneli olmalıdır.";
  }
  return null;
}

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(`addresses:${user.id}`, 20, 60_000);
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

  const { data, error } = await supabase
    .from("user_addresses")
    .select("*")
    .eq("user_id", user.id)
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[addresses] GET hatası:", error);
    return NextResponse.json(
      { error: "Adresler yüklenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ addresses: data ?? [] });
}

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(`addresses:${user.id}`, 20, 60_000);
  if (rateLimited) return rateLimited;

  let body: AddressBody;
  try {
    body = (await request.json()) as AddressBody;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const validationError = validateAddressBody(body);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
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

  const { count } = await supabase
    .from("user_addresses")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id);

  const isDefault = body.isDefault ?? (count ?? 0) === 0;

  const { data, error } = await supabase
    .from("user_addresses")
    .insert({
      user_id: user.id,
      label: body.label!.trim(),
      full_name: body.fullName!.trim(),
      phone: body.phone!.trim(),
      city: body.city!.trim(),
      district: body.district!.trim(),
      street_address: body.streetAddress!.trim(),
      postal_code: body.postalCode!.trim(),
      is_default: isDefault,
    })
    .select("*")
    .single();

  if (error) {
    console.error("[addresses] POST hatası:", error);
    return NextResponse.json(
      { error: "Adres kaydedilemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ address: data });
}
