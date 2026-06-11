import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/app/api/_lib/rate-limit";
import { getUserFromRequest } from "@/app/api/_lib/supabase-auth";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

type RouteContext = { params: Promise<{ id: string }> };

type ReviewBody = {
  rating?: number;
  comment?: string;
};

export async function GET(_request: Request, context: RouteContext) {
  const { id: productId } = await context.params;

  let supabase;
  try {
    supabase = createAdminClient();
  } catch {
    return NextResponse.json(
      { error: "Sunucu yapılandırması eksik." },
      { status: 500 },
    );
  }

  const { data: reviews, error } = await supabase
    .from("product_reviews")
    .select("id, product_id, user_id, user_name, rating, comment, created_at")
    .eq("product_id", productId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[reviews] GET hatası:", error);
    return NextResponse.json(
      { error: "Yorumlar yüklenemedi." },
      { status: 500 },
    );
  }

  const list = reviews ?? [];
  const average =
    list.length > 0
      ? Math.round(
          (list.reduce((sum, r) => sum + r.rating, 0) / list.length) * 10,
        ) / 10
      : 0;

  return NextResponse.json({
    reviews: list,
    average,
    count: list.length,
  });
}

export async function POST(request: Request, context: RouteContext) {
  const clientIp = getClientIp(request);
  const rateLimit = await checkRateLimit(
    `review:${clientIp}`,
    5,
    15 * 60_000,
  );

  if (!rateLimit.allowed) {
    return NextResponse.json(
      { error: "Çok fazla deneme. Lütfen biraz bekleyin." },
      { status: 429 },
    );
  }

  const user = await getUserFromRequest(request);
  if (!user) {
    return NextResponse.json(
      { error: "Yorum yapmak için giriş yapmalısınız." },
      { status: 401 },
    );
  }

  const { id: productId } = await context.params;

  let body: ReviewBody;
  try {
    body = (await request.json()) as ReviewBody;
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const rating = body.rating;
  const comment = body.comment?.trim() ?? "";

  if (!rating || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Geçerli bir puan seçin." }, { status: 400 });
  }

  if (comment.length < 3) {
    return NextResponse.json(
      { error: "Yorum en az 3 karakter olmalıdır." },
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

  const { data: product } = await supabase
    .from("products")
    .select("id")
    .eq("id", productId)
    .eq("is_active", true)
    .single();

  if (!product) {
    return NextResponse.json({ error: "Ürün bulunamadı." }, { status: 404 });
  }

  const orderStatuses = ["paid", "pending", "shipped", "delivered"];
  const userEmail = user.email?.toLowerCase() ?? "";

  const [{ data: byUserId }, { data: byEmail }] = await Promise.all([
    supabase
      .from("order_items")
      .select("id, orders!inner(status)")
      .eq("product_id", productId)
      .eq("orders.user_id", user.id)
      .in("orders.status", orderStatuses)
      .limit(1),
    userEmail
      ? supabase
          .from("order_items")
          .select("id, orders!inner(status)")
          .eq("product_id", productId)
          .ilike("orders.customer_email", userEmail)
          .in("orders.status", orderStatuses)
          .limit(1)
      : Promise.resolve({ data: [] }),
  ]);

  const hasPurchased =
    (byUserId?.length ?? 0) > 0 || (byEmail?.length ?? 0) > 0;

  if (!hasPurchased) {
    return NextResponse.json(
      { error: "Yorum yapmak için bu ürünü satın almış olmalısınız." },
      { status: 403 },
    );
  }

  const userName =
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split("@")[0] ||
    "Üye";

  const { data, error } = await supabase
    .from("product_reviews")
    .upsert(
      {
        product_id: productId,
        user_id: user.id,
        user_name: userName,
        rating,
        comment,
      },
      { onConflict: "product_id,user_id" },
    )
    .select("id, product_id, user_id, user_name, rating, comment, created_at")
    .single();

  if (error) {
    console.error("[reviews] POST hatası:", error);
    return NextResponse.json(
      { error: "Yorum kaydedilemedi." },
      { status: 500 },
    );
  }

  return NextResponse.json({ review: data });
}
