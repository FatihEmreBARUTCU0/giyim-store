import { createResendClient, getEmailFrom } from "@/lib/email-config";
import { formatPrice, FREE_SHIPPING_THRESHOLD, SHIPPING_COST } from "@/lib/pricing";

export type OrderEmailItem = {
  name: string;
  quantity: number;
  unit_price: number;
};

export type OrderEmailData = {
  orderId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  city: string;
  district: string;
  streetAddress: string;
  postalCode: string;
  items: OrderEmailItem[];
  subtotal: number;
  shipping: number;
  totalAmount: number;
};

function shortOrderId(orderId: string): string {
  return orderId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

function formatAddress(data: OrderEmailData): string {
  return `${data.streetAddress}, ${data.district}/${data.city} ${data.postalCode}`;
}

function itemsTableHtml(items: OrderEmailItem[]): string {
  const rows = items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#1a1a1a;">
          ${item.name}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#666;text-align:center;">
          ${item.quantity}
        </td>
        <td style="padding:10px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#1a1a1a;text-align:right;">
          ${formatPrice(item.unit_price * item.quantity)}
        </td>
      </tr>`,
    )
    .join("");

  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <thead>
        <tr>
          <th style="padding-bottom:8px;border-bottom:2px solid #1a1a1a;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#666;text-align:left;font-weight:500;">Ürün</th>
          <th style="padding-bottom:8px;border-bottom:2px solid #1a1a1a;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#666;text-align:center;font-weight:500;">Adet</th>
          <th style="padding-bottom:8px;border-bottom:2px solid #1a1a1a;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#666;text-align:right;font-weight:500;">Tutar</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function buildCustomerHtml(data: OrderEmailData): string {
  const shortId = shortOrderId(data.orderId);
  const shippingText =
    data.shipping === 0
      ? '<span style="color:#16a34a;">Ücretsiz</span>'
      : formatPrice(data.shipping);

  return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e5e5;">

        <!-- Header -->
        <tr>
          <td style="background:#1a1a1a;padding:32px 40px;text-align:center;">
            <p style="margin:0;font-size:22px;font-weight:300;letter-spacing:0.15em;color:#ffffff;text-transform:uppercase;">
              Giyim Store
            </p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:40px;">

            <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.15em;color:#999;">
              Sipariş Onayı
            </p>
            <h1 style="margin:0 0 32px;font-size:24px;font-weight:300;color:#1a1a1a;">
              Merhaba, ${data.customerName.split(" ")[0]}!
            </h1>

            <p style="margin:0 0 32px;font-size:15px;line-height:1.6;color:#555;">
              Siparişiniz başarıyla alındı ve hazırlanmaya başlandı. 
              Kargoya verildiğinde sizi bilgilendireceğiz.
            </p>

            <!-- Order ID badge -->
            <table width="100%" cellpadding="0" cellspacing="0" style="background:#f9f9f9;border:1px solid #e5e5e5;margin-bottom:32px;">
              <tr>
                <td style="padding:16px 20px;">
                  <p style="margin:0;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#999;">Sipariş Numarası</p>
                  <p style="margin:4px 0 0;font-size:18px;font-weight:500;color:#1a1a1a;font-family:monospace;">#${shortId}</p>
                </td>
              </tr>
            </table>

            <!-- Items -->
            <p style="margin:0 0 16px;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#999;">Sipariş Detayı</p>
            ${itemsTableHtml(data.items)}

            <!-- Totals -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#666;">Ara Toplam</td>
                <td style="padding:6px 0;font-size:14px;color:#1a1a1a;text-align:right;">${formatPrice(data.subtotal)}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#666;">Kargo</td>
                <td style="padding:6px 0;font-size:14px;text-align:right;">${shippingText}</td>
              </tr>
              ${
                data.shipping > 0
                  ? `<tr>
                      <td colspan="2" style="padding:4px 0;font-size:12px;color:#999;">
                        ${formatPrice(FREE_SHIPPING_THRESHOLD - data.subtotal)} daha alışveriş yaparak ücretsiz kargoya ulaşabilirdiniz
                      </td>
                    </tr>`
                  : ""
              }
              <tr>
                <td style="padding:12px 0 0;font-size:16px;font-weight:600;color:#1a1a1a;border-top:1px solid #e5e5e5;">Toplam</td>
                <td style="padding:12px 0 0;font-size:16px;font-weight:600;color:#1a1a1a;text-align:right;border-top:1px solid #e5e5e5;">${formatPrice(data.totalAmount)}</td>
              </tr>
            </table>

            <!-- Delivery -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:32px;background:#f9f9f9;border:1px solid #e5e5e5;">
              <tr>
                <td style="padding:20px;">
                  <p style="margin:0 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#999;">Teslimat Adresi</p>
                  <p style="margin:0;font-size:14px;line-height:1.6;color:#1a1a1a;">${formatAddress(data)}</p>
                  <p style="margin:4px 0 0;font-size:13px;color:#666;">${data.customerPhone}</p>
                </td>
              </tr>
            </table>

          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="background:#f9f9f9;border-top:1px solid #e5e5e5;padding:24px 40px;text-align:center;">
            <p style="margin:0;font-size:12px;color:#999;line-height:1.6;">
              Herhangi bir sorunuz için bize ulaşabilirsiniz.<br>
              Bu e-posta otomatik olarak gönderilmiştir.
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function buildAdminHtml(data: OrderEmailData): string {
  const shortId = shortOrderId(data.orderId);

  return `<!DOCTYPE html>
<html lang="tr">
<head><meta charset="UTF-8"></head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:40px 20px;">
    <tr><td align="center">
      <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e5e5e5;">

        <tr>
          <td style="background:#1a1a1a;padding:24px 40px;">
            <p style="margin:0;font-size:13px;text-transform:uppercase;letter-spacing:0.15em;color:#ffffff;">
              Yeni Sipariş — #${shortId}
            </p>
          </td>
        </tr>

        <tr>
          <td style="padding:32px 40px;">

            <!-- Customer -->
            <p style="margin:0 0 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#999;">Müşteri Bilgileri</p>
            <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e5e5;margin-bottom:28px;">
              <tr>
                <td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#999;width:120px;">Ad Soyad</td>
                <td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;font-size:14px;color:#1a1a1a;">${data.customerName}</td>
              </tr>
              <tr>
                <td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#999;">E-posta</td>
                <td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;font-size:14px;color:#1a1a1a;">${data.customerEmail}</td>
              </tr>
              <tr>
                <td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;font-size:12px;color:#999;">Telefon</td>
                <td style="padding:10px 16px;border-bottom:1px solid #f0f0f0;font-size:14px;color:#1a1a1a;">${data.customerPhone}</td>
              </tr>
              <tr>
                <td style="padding:10px 16px;font-size:12px;color:#999;">Adres</td>
                <td style="padding:10px 16px;font-size:14px;color:#1a1a1a;line-height:1.5;">${formatAddress(data)}</td>
              </tr>
            </table>

            <!-- Items -->
            <p style="margin:0 0 12px;font-size:11px;text-transform:uppercase;letter-spacing:0.1em;color:#999;">Ürünler</p>
            ${itemsTableHtml(data.items)}

            <!-- Totals -->
            <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#666;">Ara Toplam</td>
                <td style="padding:6px 0;font-size:14px;color:#1a1a1a;text-align:right;">${formatPrice(data.subtotal)}</td>
              </tr>
              <tr>
                <td style="padding:6px 0;font-size:14px;color:#666;">Kargo</td>
                <td style="padding:6px 0;font-size:14px;color:#1a1a1a;text-align:right;">${data.shipping === 0 ? "Ücretsiz" : formatPrice(data.shipping)}</td>
              </tr>
              <tr>
                <td style="padding:12px 0 0;font-size:16px;font-weight:600;color:#1a1a1a;border-top:1px solid #e5e5e5;">Toplam</td>
                <td style="padding:12px 0 0;font-size:16px;font-weight:600;color:#1a1a1a;text-align:right;border-top:1px solid #e5e5e5;">${formatPrice(data.totalAmount)}</td>
              </tr>
            </table>

            <p style="margin:24px 0 0;font-size:12px;color:#999;">Sipariş ID: ${data.orderId}</p>

          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

export async function sendOrderEmails(data: OrderEmailData): Promise<void> {
  const resend = createResendClient();
  if (!resend) {
    console.error("[email] RESEND_API_KEY tanımlı değil, mail gönderilmedi.");
    return;
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const shortId = shortOrderId(data.orderId);
  const from = getEmailFrom();

  const canEmailCustomer = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    data.customerEmail.trim(),
  );

  const [customerResult, adminResult] = await Promise.allSettled([
    canEmailCustomer
      ? resend.emails.send({
          from,
          to: data.customerEmail,
          subject: `Siparişiniz Alındı — #${shortId}`,
          html: buildCustomerHtml(data),
        })
      : Promise.resolve(null),
    adminEmail
      ? resend.emails.send({
          from,
          to: adminEmail,
          subject: `Yeni Sipariş — #${shortId} — ${formatPrice(data.totalAmount)}`,
          html: buildAdminHtml(data),
        })
      : Promise.resolve(null),
  ]);

  if (customerResult.status === "rejected") {
    console.error("[email] Müşteri maili gönderilemedi:", customerResult.reason);
  }

  if (adminResult.status === "rejected") {
    console.error("[email] Admin maili gönderilemedi:", adminResult.reason);
  }

  if (
    customerResult.status === "fulfilled" &&
    customerResult.value &&
    "error" in customerResult.value &&
    customerResult.value.error
  ) {
    console.error("[email] Resend müşteri hatası:", customerResult.value.error);
  }

  if (
    adminResult.status === "fulfilled" &&
    adminResult.value &&
    "error" in adminResult.value &&
    adminResult.value.error
  ) {
    console.error("[email] Resend admin hatası:", adminResult.value.error);
  }
}
