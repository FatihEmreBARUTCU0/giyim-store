"use client";

import { useState } from "react";
import { useCart } from "@/lib/CartContext";

const SIZES = ["XS", "S", "M", "L", "XL"] as const;

type ProductActionsProps = {
  id: string;
  name: string;
  price: number;
  image_url: string | null;
  stock: number;
};

export default function ProductActions({
  id,
  name,
  price,
  image_url,
  stock,
}: ProductActionsProps) {
  const { addToCart } = useCart();
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [added, setAdded] = useState(false);

  const inStock = stock > 0;

  function handleAddToCart() {
    if (!selectedSize) {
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
      size: selectedSize,
      quantity,
      stock,
    });
    setAdded(true);
    setQuantity(1);
  }

  return (
    <div className="mt-8">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
          Beden
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {SIZES.map((size) => {
            const isSelected = selectedSize === size;
            return (
              <button
                key={size}
                type="button"
                disabled={!inStock}
                onClick={() => {
                  setSelectedSize(size);
                  setSizeError(false);
                  setAdded(false);
                }}
                className={`min-w-12 border px-4 py-2.5 text-xs font-medium uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  isSelected
                    ? "border-black bg-black text-white"
                    : "border-black bg-white text-black hover:bg-neutral-50"
                }`}
              >
                {size}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-8">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-neutral-500">
          Adet
        </p>
        <div className="mt-3 inline-flex items-center border border-black">
          <button
            type="button"
            disabled={!inStock || quantity <= 1}
            onClick={() => {
              setQuantity((q) => Math.max(1, q - 1));
              setAdded(false);
            }}
            className="flex h-11 w-11 items-center justify-center text-lg transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Adedi azalt"
          >
            −
          </button>
          <span className="flex h-11 w-12 items-center justify-center border-x border-black text-sm font-medium">
            {quantity}
          </span>
          <button
            type="button"
            disabled={!inStock || quantity >= stock}
            onClick={() => {
              setQuantity((q) => Math.min(stock, q + 1));
              setAdded(false);
            }}
            className="flex h-11 w-11 items-center justify-center text-lg transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Adedi artır"
          >
            +
          </button>
        </div>
      </div>

      <p className="mt-6 text-sm text-neutral-500">
        {inStock ? `${stock} adet stokta` : "Stokta yok"}
      </p>

      {sizeError && (
        <p className="mt-6 text-sm text-red-600">Lütfen beden seçiniz</p>
      )}

      {added && (
        <p className="mt-6 text-sm text-green-700">Ürün sepete eklendi.</p>
      )}

      <button
        type="button"
        disabled={!inStock}
        onClick={handleAddToCart}
        className="mt-6 w-full border border-black bg-black py-4 text-xs font-medium uppercase tracking-[0.15em] text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:border-neutral-200 disabled:bg-neutral-200 disabled:text-neutral-400 sm:w-auto sm:px-16"
      >
        Sepete Ekle
      </button>

      <div className="mt-6 space-y-2 text-sm text-neutral-500">
        <p>🚚 500₺ ve üzeri siparişlerde ücretsiz kargo</p>
        <p>↩ 14 gün içinde ücretsiz iade</p>
      </div>
    </div>
  );
}
