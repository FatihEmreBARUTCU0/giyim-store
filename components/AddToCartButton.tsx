"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/lib/CartContext";

type AddToCartButtonProps = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
  defaultSize?: string;
  requireSizeSelection?: boolean;
};

export default function AddToCartButton({
  id,
  name,
  price,
  image_url,
  stock,
  defaultSize,
  requireSizeSelection = false,
}: AddToCartButtonProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);

  const inStock = stock > 0;

  function handleClick() {
    if (requireSizeSelection) {
      router.push(`/urun/${id}`);
      return;
    }

    if (!defaultSize) {
      setSizeError(true);
      setAdded(false);
      return;
    }

    setSizeError(false);
    addToCart({
      id,
      name,
      price,
      image_url: image_url ?? "",
      size: defaultSize,
      quantity: 1,
      stock,
    });
    setAdded(true);
  }

  return (
    <div>
      <button
        type="button"
        disabled={!inStock}
        onClick={handleClick}
        className="mt-3 w-full border border-black bg-white py-3 text-xs font-medium uppercase tracking-[0.15em] text-black transition-colors hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:border-neutral-200 disabled:text-neutral-300 disabled:hover:bg-white"
      >
        Sepete Ekle
      </button>

      {sizeError && (
        <p className="mt-2 text-xs text-red-600">Lütfen beden seçiniz</p>
      )}

      {added && (
        <p className="mt-2 text-xs text-green-700">Ürün sepete eklendi.</p>
      )}
    </div>
  );
}
