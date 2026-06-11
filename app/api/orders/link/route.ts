import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/app/api/_lib/rate-limit";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

export async function POST(request: Request) {
  const user = await getUserFromRequest(request);
  if (!user?.email) {
    return NextResponse.json({ error: "Giriş yapmalısınız." }, { status: 401 });
  }

  const rateLimited = await enforceRateLimit(
    `orders-link:${user.id}`,
    5,
    15 * 60_000,
  );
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

  const { error } = await supabase
    .from("orders")
    .update({ user_id: user.id })
    .eq("customer_email", user.email.toLowerCase())
    .is("user_id", null)
    .in("status", ["paid", "pending", "shipped", "delivered"]);

  if (error) {
    console.error("[orders/link] Hata:", error);
    return NextResponse.json(
      { error: "Siparişler bağlanamadı." },
      { status: 500 },
    );
  }

  return NextResponse.json({ success: true });
}
