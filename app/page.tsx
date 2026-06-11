import { Suspense } from "react";
import { createAdminClient } from "@/app/api/_lib/supabase-admin";
import Footer from "@/components/Footer";
import Hero from "@/components/Hero";
import Navbar from "@/components/Navbar";
import ProductGrid from "@/components/ProductGrid";
import ScrollToSection from "@/components/ScrollToSection";

export const dynamic = "force-dynamic";

type ProductRow = {
  id: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
  created_at: string;
  categories: { slug: string } | { slug: string }[] | null;
};

export default async function Home() {
  let products: ProductRow[] | null = null;
  let error: { message: string } | null = null;

  try {
    const supabase = createAdminClient();
    const result = await supabase
      .from("products")
      .select("id, name, price, stock, image_url, created_at, categories(slug)")
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    products = result.data as ProductRow[] | null;
    error = result.error;
  } catch {
    error = { message: "Sunucu yapılandırması eksik." };
  }

  return (
    <div className="min-h-full bg-white text-black">
      <Suspense fallback={null}>
        <ScrollToSection />
      </Suspense>
      <Navbar />
      <Hero />

      <section id="koleksiyon" className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-28">
        <div className="mb-12 flex items-end justify-between border-b border-neutral-200 pb-6">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-400">
              Koleksiyon
            </p>
            <h2 className="mt-2 text-2xl font-light tracking-tight text-black sm:text-3xl">
              Öne Çıkan Ürünler
            </h2>
          </div>
          {products && products.length > 0 && (
            <p className="hidden text-sm text-neutral-400 sm:block">
              {products.length} ürün
            </p>
          )}
        </div>

        {error && (
          <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            Ürünler yüklenirken bir hata oluştu.
          </p>
        )}

        {!error && (!products || products.length === 0) && (
          <p className="py-20 text-center text-sm text-neutral-400">
            Henüz aktif ürün bulunmuyor.
          </p>
        )}

        {products && products.length > 0 && (
          <ProductGrid
            products={(products as ProductRow[]).map((product) => ({
              id: product.id,
              name: product.name,
              price: product.price,
              stock: product.stock,
              image_url: product.image_url,
              created_at: product.created_at,
              category_slug: Array.isArray(product.categories)
                ? (product.categories[0]?.slug ?? "")
                : (product.categories?.slug ?? ""),
            }))}
          />
        )}
      </section>

      <Footer />
    </div>
  );
}
