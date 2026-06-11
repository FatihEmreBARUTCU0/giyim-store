import StaticPageLayout from "@/components/StaticPageLayout";

export default function MesafeliSatisPage() {
  return (
    <StaticPageLayout title="Mesafeli Satış Sözleşmesi">
      <p>
        İşbu sözleşme, 6502 sayılı Tüketicinin Korunması Hakkında Kanun ve
        Mesafeli Sözleşmeler Yönetmeliği hükümleri uyarınca düzenlenmiştir.
      </p>
      <p>
        <strong className="text-black">Satıcı:</strong> Atelier Giyim
        <br />
        <strong className="text-black">E-posta:</strong> destek@atelier.com
      </p>
      <p>
        <strong className="text-black">Konu:</strong> Alıcının, satıcıya ait
        internet sitesinden elektronik ortamda siparişini verdiği ürünlerin
        satışı ve teslimi ile ilgili tarafların hak ve yükümlülüklerinin
        belirlenmesidir.
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Ürün bilgileri ve fiyatlar sipariş anındaki site içeriğine göre geçerlidir.</li>
        <li>Ödeme, Stripe altyapısı üzerinden güvenli şekilde alınır.</li>
        <li>Teslimat süresi, sipariş onayından itibaren 3–7 iş günüdür.</li>
        <li>
          Cayma hakkı: Teslimattan itibaren 14 gün içinde iade hakkınız
          bulunmaktadır (iade politikamıza bakınız).
        </li>
      </ul>
      <p>
        Siparişin tamamlanması, bu sözleşmenin tüm hükümlerinin kabul edildiği
        anlamına gelir.
      </p>
    </StaticPageLayout>
  );
}
