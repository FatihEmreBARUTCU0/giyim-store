import { NextResponse } from "next/server";
import {
  unauthorizedResponse,
  verifyAdminRequest,
} from "@/app/api/_lib/admin-auth";
import { enforceAdminApiRateLimit } from "@/app/api/_lib/admin-rate-limit";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import { parseImageUrl } from "@/app/api/_lib/validation";

type PatchBody = {
  is_active?: boolean;
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  image_url?: string | null;
  category_id?: string;
};

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!verifyAdminRequest(request)) {
    return unauthorizedResponse();
  }

  const rateLimited = await enforceAdminApiRateLimit(request);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let body: PatchBody;

  try {
    body = (await request.json()) as PatchBody;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const update: Record<string, unknown> = {};

  if (typeof body.is_active === "boolean") {
    update.is_active = body.is_active;
  }

  if (body.name !== undefined) {
    if (!body.name.trim()) {
      return NextResponse.json({ error: "Ürün adı gerekli." }, { status: 400 });
    }
    update.name = body.name.trim();
  }

  if (body.description !== undefined) {
    update.description = body.description.trim();
  }

  if (body.price !== undefined) {
    if (typeof body.price !== "number" || body.price < 0) {
      return NextResponse.json({ error: "Geçerli fiyat girin." }, { status: 400 });
    }
    update.price = body.price;
  }

  if (body.stock !== undefined) {
    if (!Number.isInteger(body.stock) || body.stock < 0) {
      return NextResponse.json({ error: "Geçerli stok girin." }, { status: 400 });
    }
    update.stock = body.stock;
  }

  if (body.image_url !== undefined) {
    const imageUrl = parseImageUrl(body.image_url);
    if (!imageUrl.ok) {
      return NextResponse.json(
        { error: "Geçerli bir resim URL'si girin (https://)." },
        { status: 400 },
      );
    }
    update.image_url = imageUrl.value;
  }

  if (body.category_id !== undefined) {
    if (!body.category_id.trim()) {
      return NextResponse.json({ error: "Kategori seçin." }, { status: 400 });
    }
    update.category_id = body.category_id;
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "Güncellenecek alan yok." }, { status: 400 });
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
    .update(update)
    .eq("id", id)
    .select(
      "id, name, description, price, stock, image_url, is_active, category_id, created_at, categories(name)",
    )
    .single();

  if (error || !product) {
    return NextResponse.json(
      { error: "Ürün güncellenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ product });
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!verifyAdminRequest(request)) {
    return unauthorizedResponse();
  }

  const rateLimited = await enforceAdminApiRateLimit(request);
  if (rateLimited) return rateLimited;

  const { id } = await params;

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const { error } = await supabase.from("products").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: "Ürün silinemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
