import { createAdminClient } from "@/app/api/_lib/supabase-admin";

type CheckoutResult = {
  orderId: string;
  accessToken: string;
};

const POLL_INTERVAL_MS = 200;
const MAX_POLL_MS = 15_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withCheckoutLock(
  paymentIntentId: string,
  fn: () => Promise<CheckoutResult>,
): Promise<CheckoutResult> {
  const supabase = createAdminClient();

  const { data: existing } = await supabase
    .from("checkout_locks")
    .select("status, result")
    .eq("payment_intent_id", paymentIntentId)
    .maybeSingle();

  if (existing?.status === "done" && existing.result) {
    const result = existing.result as CheckoutResult;
    return result;
  }

  let acquiredLock = false;

  if (!existing) {
    const { error: insertError } = await supabase.from("checkout_locks").insert({
      payment_intent_id: paymentIntentId,
      status: "processing",
    });

    if (!insertError) {
      acquiredLock = true;
    } else {
      const waited = await pollForResult(supabase, paymentIntentId);
      if (waited) return waited;
      throw new Error("Ödeme işlemi devam ediyor. Lütfen bekleyin.");
    }
  } else if (existing.status === "processing") {
    const waited = await pollForResult(supabase, paymentIntentId);
    if (waited) return waited;
    throw new Error("Ödeme işlemi devam ediyor. Lütfen bekleyin.");
  } else if (existing.status === "failed") {
    const { error: resetError } = await supabase.from("checkout_locks").upsert({
      payment_intent_id: paymentIntentId,
      status: "processing",
      result: null,
      updated_at: new Date().toISOString(),
    });

    if (!resetError) {
      acquiredLock = true;
    } else {
      throw new Error("Ödeme işlemi kilitlenemedi. Lütfen tekrar deneyin.");
    }
  }

  if (!acquiredLock && existing?.status !== "failed") {
    throw new Error("Ödeme işlemi devam ediyor. Lütfen bekleyin.");
  }

  try {
    const result = await fn();
    await supabase
      .from("checkout_locks")
      .update({
        status: "done",
        result,
        updated_at: new Date().toISOString(),
      })
      .eq("payment_intent_id", paymentIntentId);
    return result;
  } catch (error) {
    await supabase
      .from("checkout_locks")
      .update({
        status: "failed",
        updated_at: new Date().toISOString(),
      })
      .eq("payment_intent_id", paymentIntentId);
    throw error;
  }
}

async function pollForResult(
  supabase: ReturnType<typeof createAdminClient>,
  paymentIntentId: string,
): Promise<CheckoutResult | null> {
  const deadline = Date.now() + MAX_POLL_MS;

  while (Date.now() < deadline) {
    const { data } = await supabase
      .from("checkout_locks")
      .select("status, result")
      .eq("payment_intent_id", paymentIntentId)
      .maybeSingle();

    if (data?.status === "done" && data.result) {
      return data.result as CheckoutResult;
    }
    if (data?.status === "failed") {
      return null;
    }

    await sleep(POLL_INTERVAL_MS);
  }

  return null;
}
