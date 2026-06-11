import Link from "next/link";
import { notFound } from "next/navigation";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ProductActions from "@/components/ProductActions";
import ProductDetailFavorite from "@/components/ProductDetailFavorite";
import ProductImageZoom from "@/components/ProductImageZoom";
import ProductReviews from "@/components/ProductReviews";
import SimilarProducts from "@/components/SimilarProducts";
import { supabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
  }).format(price);
}

export default async function ProductPage({ params }: PageProps) {
  const { id } = await params;

  const { data: product, error } = await supabase
    .from("products")
    .select("id, name, description, price, stock, image_url, category_id")
    .eq("id", id)
    .eq("is_active", true)
    .single();

  if (error || !product) {
    notFound();
  }

  let similarProducts: {
    id: string;
    name: string;
    price: number;
    stock: number;
    image_url: string | null;
  }[] = [];

  if (product.category_id) {
    const { data } = await supabase
      .from("products")
      .select("id, name, price, stock, image_url")
      .eq("category_id", product.category_id)
      .eq("is_active", true)
      .neq("id", id)
      .limit(4);

    similarProducts = data ?? [];
  }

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

        <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="relative">
            <ProductDetailFavorite
              id={product.id}
              name={product.name}
              price={product.price}
              image_url={product.image_url}
              stock={product.stock}
            />
            {product.image_url ? (
              <ProductImageZoom
                src={product.image_url}
                alt={product.name}
              />
            ) : (
              <div className="flex aspect-[3/4] items-center justify-center bg-neutral-100 text-sm text-neutral-400">
                Görsel yok
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center">
            <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-400">
              Ürün Detayı
            </p>
            <h1 className="mt-3 text-3xl font-light tracking-tight text-black sm:text-4xl">
              {product.name}
            </h1>
            <p className="mt-6 text-3xl font-semibold text-black">
              {formatPrice(product.price)}
            </p>

            {product.description && (
              <p className="mt-8 text-base leading-relaxed text-neutral-600">
                {product.description}
              </p>
            )}

            <ProductActions
              id={product.id}
              name={product.name}
              price={product.price}
              image_url={product.image_url}
              stock={product.stock}
            />
          </div>
        </div>

        <SimilarProducts products={similarProducts} />
        <ProductReviews productId={product.id} />
      </main>

      <Footer />
    </div>
  );
}
