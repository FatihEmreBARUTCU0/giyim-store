import StaticPageLayout from "@/components/StaticPageLayout";

export default function KvkkPage() {
  return (
    <StaticPageLayout title="KVKK Aydınlatma Metni">
      <p>
        6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;)
        kapsamında, Atelier olarak kişisel verilerinizi aşağıdaki amaçlarla
        işlemekteyiz:
      </p>
      <ul className="list-disc space-y-2 pl-5">
        <li>Sipariş ve teslimat süreçlerinin yürütülmesi</li>
        <li>Müşteri hizmetleri ve iletişim faaliyetleri</li>
        <li>Yasal yükümlülüklerin yerine getirilmesi</li>
        <li>Üyelik ve hesap yönetimi</li>
      </ul>
      <p>
        Kişisel verileriniz, yalnızca belirtilen amaçlar doğrultusunda ve
        ilgili mevzuata uygun şekilde saklanmaktadır. Haklarınız hakkında
        bilgi almak için destek@atelier.com adresine başvurabilirsiniz.
      </p>
    </StaticPageLayout>
  );
}
