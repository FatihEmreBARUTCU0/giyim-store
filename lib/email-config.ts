import { Resend } from "resend";

const RESEND_SANDBOX_FROM = "onboarding@resend.dev";

export type EmailConfigError =
  | "missing_api_key"
  | "missing_from"
  | "sandbox_recipient_restricted";

export function getEmailFrom(): string {
  return process.env.EMAIL_FROM?.trim() ?? RESEND_SANDBOX_FROM;
}

export function isResendSandboxMode(): boolean {
  const from = getEmailFrom().toLowerCase();
  return from === RESEND_SANDBOX_FROM || from.endsWith("@resend.dev");
}

export function getResendAccountEmail(): string | null {
  return process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? null;
}

export function createResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

/** Gönderim öncesi yapılandırma kontrolü — kullanıcı oluşturulmadan önce çalıştırılır. */
export function validateEmailDelivery(
  recipient: string,
): { ok: true } | { ok: false; code: EmailConfigError } {
  if (!process.env.RESEND_API_KEY?.trim()) {
    return { ok: false, code: "missing_api_key" };
  }

  if (!process.env.EMAIL_FROM?.trim() && !isResendSandboxMode()) {
    return { ok: false, code: "missing_from" };
  }

  if (isResendSandboxMode()) {
    const accountEmail = getResendAccountEmail();
    if (
      accountEmail &&
      recipient.trim().toLowerCase() !== accountEmail
    ) {
      return { ok: false, code: "sandbox_recipient_restricted" };
    }
  }

  return { ok: true };
}

/** Kullanıcıya gösterilecek hata mesajı (hassas detay sızdırmaz). */
export function emailConfigErrorMessage(code: EmailConfigError): string {
  switch (code) {
    case "missing_api_key":
      return "E-posta servisi yapılandırılmamış. Lütfen daha sonra tekrar deneyin.";
    case "missing_from":
      return "E-posta servisi yapılandırılmamış. Lütfen daha sonra tekrar deneyin.";
    case "sandbox_recipient_restricted":
      return "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.";
  }
}

/** Sunucu logları için ayrıntılı mesaj (yalnızca geliştirme ortamında kullanıcıya da gösterilebilir). */
export function emailConfigErrorDetail(code: EmailConfigError): string {
  switch (code) {
    case "missing_api_key":
      return "RESEND_API_KEY ortam değişkeni tanımlı değil.";
    case "missing_from":
      return "EMAIL_FROM ortam değişkeni tanımlı değil.";
    case "sandbox_recipient_restricted": {
      const accountEmail = getResendAccountEmail() ?? "Resend hesap e-postası";
      return (
        `Resend test modu yalnızca ${accountEmail} adresine gönderim yapar. ` +
        "Üretim için resend.com/domains üzerinden alan adınızı doğrulayın " +
        "ve EMAIL_FROM değerini doğrulanmış alan adınızla güncelleyin."
      );
    }
  }
}

/** Resend API hatalarını kullanıcı mesajına çevirir. */
export function mapResendErrorToUserMessage(errorMessage: string): string {
  if (
    errorMessage.includes("verify a domain") ||
    errorMessage.includes("only send testing emails")
  ) {
    return "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.";
  }
  return "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.";
}
