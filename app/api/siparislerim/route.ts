import { NextResponse } from "next/server";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

export async function GET(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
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
    .from("orders")
    .select(
      "id, total_amount, discount_amount, coupon_code, status, created_at, order_items(id, quantity, unit_price, size, products(name))",
    )
    .eq("user_id", user.id)
    .neq("status", "awaiting_payment")
    .neq("status", "cancelled")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[siparislerim] GET hatası:", error);
    return NextResponse.json(
      { error: "Siparişler yüklenemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ orders: data ?? [] });
}
