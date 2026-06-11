import { NextResponse } from "next/server";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";

type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds?: number;
};

async function checkRateLimitSupabase(
  key: string,
  maxRequests: number,
  windowMs: number,
): Promise<RateLimitResult | null> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.rpc("check_rate_limit", {
      p_key: key,
      p_max_requests: maxRequests,
      p_window_seconds: Math.ceil(windowMs / 1000),
    });

    if (error || !data || typeof data !== "object") {
      console.error("[rate-limit] Supabase RPC hatası:", error);
      return null;
    }

    const result = data as {
      allowed?: boolean;
      retry_after_seconds?: number;
    };

    if (typeof result.allowed !== "boolean") {
      return null;
    }

    return {
      allowed: result.allowed,
      retryAfterSeconds: result.retry_after_seconds,
    };
  } catch (error) {
    console.error("[rate-limit] Beklenmeyen hata:", error);
    return null;
  }
}

export async function checkRateLimit(
  key: string,
  maxRequests = 10,
  windowMs = 60_000,
): Promise<RateLimitResult> {
  const supabaseResult = await checkRateLimitSupabase(
    key,
    maxRequests,
    windowMs,
  );

  if (supabaseResult) {
    return supabaseResult;
  }

  console.error("[rate-limit] Dağıtık rate limit kullanılamıyor, istek reddedildi.");
  return {
    allowed: false,
    retryAfterSeconds: Math.ceil(windowMs / 1000),
  };
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() ?? "unknown";
  }

  return request.headers.get("x-real-ip") ?? "unknown";
}

export function tooManyRequestsResponse(
  retryAfterSeconds?: number,
): NextResponse {
  return NextResponse.json(
    { error: "Çok fazla istek. Lütfen biraz bekleyin." },
    {
      status: 429,
      headers: retryAfterSeconds
        ? { "Retry-After": String(retryAfterSeconds) }
        : undefined,
    },
  );
}

export async function enforceRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number,
): Promise<NextResponse | null> {
  const rateLimit = await checkRateLimit(key, maxRequests, windowMs);
  if (!rateLimit.allowed) {
    return tooManyRequestsResponse(rateLimit.retryAfterSeconds);
  }
  return null;
}
