"use client";

import Image from "next/image";
import Link from "next/link";
import AddToCartButton from "@/components/AddToCartButton";
import FavoriteButton from "@/components/FavoriteButton";

type ProductCardProps = {
  id: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
};

function formatPrice(price: number) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
  }).format(price);
}

export default function ProductCard({
  id,
  name,
  price,
  stock,
  image_url,
}: ProductCardProps) {
  return (
    <article className="group">
      <Link href={`/urun/${id}`} className="block">
        <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100">
          <FavoriteButton
            product={{ id, name, price, image_url, stock }}
            className="absolute right-3 top-3 z-10"
          />
          {image_url ? (
            <Image
              src={image_url}
              alt={name}
              fill
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              sizes="(max-width: 768px) 100vw, 33vw"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-neutral-400">
              Görsel yok
            </div>
          )}
        </div>

        <div className="mt-4 space-y-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-sm font-medium tracking-wide text-black">
              {name}
            </h2>
            <p className="shrink-0 text-sm font-semibold text-black">
              {formatPrice(price)}
            </p>
          </div>

          <p className="text-xs text-neutral-400">
            {stock > 0 ? `${stock} adet stokta` : "Stokta yok"}
          </p>
        </div>
      </Link>

      <AddToCartButton
        id={id}
        name={name}
        price={price}
        image_url={image_url}
        stock={stock}
        requireSizeSelection
      />
    </article>
  );
}
