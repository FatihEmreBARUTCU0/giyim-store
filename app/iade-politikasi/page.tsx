import StaticPageLayout from "@/components/StaticPageLayout";

export default function IadePolitikasiPage() {
  return (
    <StaticPageLayout title="İade Politikası">
      <p>
        Satın aldığınız ürünleri, teslimat tarihinden itibaren 14 gün içinde
        koşulsuz olarak iade edebilirsiniz.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Ürün kullanılmamış ve etiketleri sökülmemiş olmalıdır.</li>
        <li>İade kargo ücreti Atelier tarafından karşılanır.</li>
        <li>İade onayı sonrası ödemeniz 5–10 iş günü içinde iade edilir.</li>
      </ul>
      <p>
        İade talebi için destek@atelier.com adresine sipariş numaranızla
        birlikte başvurun.
      </p>
    </StaticPageLayout>
  );
}
