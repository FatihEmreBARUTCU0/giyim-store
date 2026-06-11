"use client";

import FavoriteButton from "@/components/FavoriteButton";

type ProductDetailFavoriteProps = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
};

export default function ProductDetailFavorite(props: ProductDetailFavoriteProps) {
  return (
    <FavoriteButton
      product={props}
      className="absolute right-4 top-4 z-10 h-11 w-11"
    />
  );
}
