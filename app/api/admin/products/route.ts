import { NextResponse } from "next/server";
import {
  unauthorizedResponse,
  verifyAdminRequest,
} from "@/app/api/_lib/admin-auth";
import { enforceAdminApiRateLimit } from "@/app/api/_lib/admin-rate-limit";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import { parseImageUrl } from "@/app/api/_lib/validation";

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

  const { data: products, error } = await supabase
    .from("products")
    .select(
      "id, name, description, price, stock, image_url, is_active, category_id, created_at, categories(name)",
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Ürünler yüklenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ products });
}

export async function POST(request: Request) {
  if (!verifyAdminRequest(request)) {
    return unauthorizedResponse();
  }

  const rateLimited = await enforceAdminApiRateLimit(request);
  if (rateLimited) return rateLimited;

  let body: {
    name?: string;
    description?: string;
    price?: number;
    stock?: number;
    image_url?: string;
    category_id?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  if (!body.name?.trim()) {
    return NextResponse.json({ error: "Ürün adı gerekli." }, { status: 400 });
  }

  if (typeof body.price !== "number" || body.price < 0) {
    return NextResponse.json({ error: "Geçerli fiyat girin." }, { status: 400 });
  }

  if (!Number.isInteger(body.stock) || (body.stock ?? 0) < 0) {
    return NextResponse.json({ error: "Geçerli stok girin." }, { status: 400 });
  }

  if (!body.category_id?.trim()) {
    return NextResponse.json({ error: "Kategori seçin." }, { status: 400 });
  }

  const imageUrl = parseImageUrl(body.image_url);
  if (!imageUrl.ok) {
    return NextResponse.json(
      { error: "Geçerli bir resim URL'si girin (https://)." },
      { status: 400 },
    );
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

  const { data: product, error } = await supabase
    .from("products")
    .insert({
      name: body.name.trim(),
      description: body.description?.trim() ?? "",
      price: body.price,
      stock: body.stock ?? 0,
      image_url: imageUrl.value,
      category_id: body.category_id,
      is_active: true,
    })
    .select("id")
    .single();

  if (error || !product) {
    return NextResponse.json(
      { error: "Ürün eklenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ productId: product.id });
}
