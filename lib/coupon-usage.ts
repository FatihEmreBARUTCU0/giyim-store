import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import type { Coupon } from "@/lib/coupons";

export async function getUserCouponUsageCount(
  userId: string,
  couponCode: string,
): Promise<number | null> {
  try {
    const supabase = createAdminClient();
    const { count, error } = await supabase
      .from("coupon_usages")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("coupon_code", couponCode.trim().toUpperCase());

    if (error) {
      console.error("[coupon-usage] Kullanım sayısı alınamadı:", error);
      return null;
    }

    return count ?? 0;
  } catch (error) {
    console.error("[coupon-usage] Beklenmeyen hata:", error);
    return null;
  }
}

export async function assertCouponAvailableForUser(
  coupon: Coupon,
  userId: string | null | undefined,
): Promise<{ error?: string; status?: number }> {
  if (coupon.maxUsesPerUser && !userId) {
    return {
      error: "Kupon kullanmak için giriş yapmalısınız.",
      status: 400,
    };
  }

  if (!coupon.maxUsesPerUser || !userId) {
    return {};
  }

  const usageCount = await getUserCouponUsageCount(userId, coupon.code);
  if (usageCount === null) {
    return { error: "Kupon doğrulanamadı.", status: 500 };
  }

  if (usageCount >= coupon.maxUsesPerUser) {
    return {
      error: "Bu kuponu kullanım limitinize ulaştınız.",
      status: 400,
    };
  }

  return {};
}

export async function recordCouponUsage(
  userId: string,
  couponCode: string,
): Promise<void> {
  try {
    const supabase = createAdminClient();
    const { error } = await supabase.from("coupon_usages").insert({
      user_id: userId,
      coupon_code: couponCode.trim().toUpperCase(),
    });

    if (error) {
      console.error("[coupon-usage] Kullanım kaydı hatası:", error);
    }
  } catch (error) {
    console.error("[coupon-usage] Beklenmeyen kayıt hatası:", error);
  }
}
