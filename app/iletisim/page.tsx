import StaticPageLayout from "@/components/StaticPageLayout";

export default function IletisimPage() {
  return (
    <StaticPageLayout title="İletişim">
      <p>
        Sorularınız, önerileriniz veya siparişlerinizle ilgili destek için
        bizimle iletişime geçebilirsiniz.
      </p>
      <p>
        <strong className="text-black">E-posta:</strong> destek@atelier.com
      </p>
      <p>
        <strong className="text-black">Telefon:</strong> +90 (212) 000 00 00
      </p>
      <p>
        <strong className="text-black">Adres:</strong> İstanbul, Türkiye
      </p>
      <p>Çalışma saatleri: Pazartesi – Cuma, 09:00 – 18:00</p>
    </StaticPageLayout>
  );
}
