import Link from "next/link";
import CartView from "@/components/CartView";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

export default function CartPage() {
  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10 lg:py-16">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-neutral-500 transition-colors hover:text-black"
        >
          ← Alışverişe Devam Et
        </Link>

        <h1 className="mt-8 text-3xl font-light tracking-tight text-black">
          Sepetim
        </h1>

        <div className="mt-10">
          <CartView />
        </div>
      </main>

      <Footer />
    </div>
  );
}
