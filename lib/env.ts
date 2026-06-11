const REQUIRED_ENV_VARS = ["STRIPE_WEBHOOK_SECRET"] as const;

export function assertRequiredEnv(): void {
  const missing = REQUIRED_ENV_VARS.filter(
    (key) => !process.env[key]?.trim(),
  );

  if (missing.length > 0) {
    throw new Error(
      `Gerekli ortam değişkenleri eksik: ${missing.join(", ")}. Uygulama başlatılamıyor.`,
    );
  }
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!secret) {
    throw new Error("STRIPE_WEBHOOK_SECRET tanımlı değil.");
  }
  return secret;
}
