import {
  createResendClient,
  emailConfigErrorMessage,
  getEmailFrom,
  mapResendErrorToUserMessage,
  type EmailConfigError,
  validateEmailDelivery,
} from "@/lib/email-config";

function buildSignupConfirmationHtml(
  fullName: string,
  confirmationUrl: string,
): string {
  const firstName = fullName.trim().split(" ")[0] || "Merhaba";

  return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 16px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border:1px solid #e5e5e5;">
        <tr>
          <td align="center" style="background:#1a1a1a;padding:36px 40px;">
            <p style="margin:0;font-size:20px;font-weight:400;letter-spacing:0.35em;color:#fff;text-transform:uppercase;">ATELİER</p>
          </td>
        </tr>
        <tr>
          <td style="padding:48px 40px 40px;">
            <p style="margin:0 0 12px;font-size:11px;letter-spacing:0.2em;text-transform:uppercase;color:#999;">Hesap Doğrulama</p>
            <h1 style="margin:0 0 20px;font-size:26px;font-weight:300;color:#1a1a1a;">E-posta Adresinizi Doğrulayın</h1>
            <p style="margin:0 0 32px;font-size:15px;line-height:1.7;color:#666;">
              Merhaba ${firstName}, ATELİER hesabınızı oluşturduğunuz için teşekkürler.
              Alışverişe başlamadan önce e-posta adresinizi doğrulamanız gerekiyor.
            </p>
            <table width="100%" cellpadding="0" cellspacing="0">
              <tr>
                <td align="center" style="padding-bottom:32px;">
                  <a href="${confirmationUrl}" style="display:inline-block;background:#1a1a1a;color:#fff;font-size:12px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;text-decoration:none;padding:16px 40px;">
                    E-postamı Doğrula
                  </a>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:13px;line-height:1.6;color:#999;">Buton çalışmıyorsa bu bağlantıyı tarayıcınıza yapıştırın:</p>
            <p style="margin:8px 0 0;font-size:12px;line-height:1.5;color:#1a1a1a;word-break:break-all;">
              <a href="${confirmationUrl}" style="color:#1a1a1a;">${confirmationUrl}</a>
            </p>
          </td>
        </tr>
        <tr>
          <td style="background:#f9f9f9;border-top:1px solid #e5e5e5;padding:24px 40px;text-align:center;">
            <p style="margin:0;font-size:12px;line-height:1.6;color:#999;">Bu maili siz talep etmediyseniz dikkate almayın.</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendSignupConfirmationEmail(
  to: string,
  fullName: string,
  confirmationUrl: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const configCheck = validateEmailDelivery(to);
  if (!configCheck.ok) {
    return { ok: false, error: configCheck.code };
  }

  const resend = createResendClient();
  if (!resend) {
    return { ok: false, error: "missing_api_key" };
  }

  const { error } = await resend.emails.send({
    from: getEmailFrom(),
    to,
    subject: "ATELİER — E-posta Adresinizi Doğrulayın",
    html: buildSignupConfirmationHtml(fullName, confirmationUrl),
  });

  if (error) {
    console.error("[auth-email] Resend hatası:", error);
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export function resolveSignupEmailError(error: string): string {
  if (
    error === "missing_api_key" ||
    error === "missing_from" ||
    error === "sandbox_recipient_restricted"
  ) {
    return emailConfigErrorMessage(error as EmailConfigError);
  }
  return mapResendErrorToUserMessage(error);
}
