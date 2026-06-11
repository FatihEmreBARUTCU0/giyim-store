import Link from "next/link";

const FOOTER_LINKS = [
  { href: "/iletisim", label: "İletişim" },
  { href: "/hakkimizda", label: "Hakkımızda" },
  { href: "/mesafeli-satis", label: "Mesafeli Satış" },
  { href: "/kvkk", label: "KVKK" },
  { href: "/iade-politikasi", label: "İade Politikası" },
] as const;

export default function Footer() {
  return (
    <footer className="mt-auto border-t border-neutral-200 bg-white">
      <div className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
          <p className="text-sm font-medium uppercase text-black">
            <span className="inline-block select-none tracking-[0.25em] -mr-[0.25em]">
              Atelier
            </span>
          </p>
          <nav className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-xs uppercase tracking-[0.15em] text-neutral-500 transition-colors hover:text-black"
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-8 text-center text-xs uppercase tracking-[0.2em] text-neutral-400">
          © 2026 Atelier. Tüm hakları saklıdır.
        </p>
      </div>
    </footer>
  );
}
