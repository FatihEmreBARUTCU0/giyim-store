"use client";

import Link from "next/link";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/lib/WishlistContext";

export default function FavorilerPage() {
  const { items, isHydrated } = useWishlist();

  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />

      <main className="mx-auto max-w-7xl px-6 py-10 lg:px-10 lg:py-16">
        <h1 className="text-3xl font-light tracking-tight text-black">
          Favorilerim
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Beğendiğiniz ürünler burada listelenir.
        </p>

        <div className="mt-10">
          {!isHydrated ? (
            <p className="text-sm text-neutral-500">Yükleniyor...</p>
          ) : items.length === 0 ? (
            <div className="border border-neutral-200 px-8 py-16 text-center">
              <p className="text-neutral-500">Henüz favori ürününüz yok.</p>
              <Link
                href="/"
                className="mt-4 inline-block border border-black bg-black px-6 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800"
              >
                Alışverişe Başla
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  price={product.price}
                  stock={product.stock}
                  image_url={product.image_url}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
