import { NextResponse } from "next/server";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

type RefreshBody = {
  productIds?: string[];
};

export async function POST(request: Request) {
  let body: RefreshBody;

  try {
    body = (await request.json()) as RefreshBody;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const productIds = [...new Set((body.productIds ?? []).filter(Boolean))];

  if (productIds.length === 0) {
    return NextResponse.json({ products: [] });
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

  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, price, stock, image_url, is_active")
    .in("id", productIds);

  if (error) {
    console.error("[cart/refresh] Ürünler alınamadı:", error);
    return NextResponse.json(
      { error: "Ürün bilgileri alınamadı." },
      { status: 500 },
    );
  }

  return NextResponse.json({ products: products ?? [] });
}
