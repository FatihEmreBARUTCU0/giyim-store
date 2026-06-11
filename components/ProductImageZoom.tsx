"use client";

import Image from "next/image";
import { useState } from "react";

type ProductImageZoomProps = {
  src: string;
  alt: string;
};

export default function ProductImageZoom({ src, alt }: ProductImageZoomProps) {
  const [isZoomed, setIsZoomed] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsZoomed(true)}
        className="group relative aspect-[3/4] w-full overflow-hidden bg-neutral-100"
        aria-label="Görseli büyüt"
      >
        <Image
          src={src}
          alt={alt}
          fill
          priority
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          sizes="(max-width: 1024px) 100vw, 50vw"
        />
        <span className="absolute bottom-4 right-4 bg-white/90 px-3 py-1 text-xs text-neutral-600">
          Büyüt
        </span>
      </button>

      {isZoomed && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-6"
          onClick={() => setIsZoomed(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Ürün görseli"
        >
          <button
            type="button"
            onClick={() => setIsZoomed(false)}
            className="absolute right-6 top-6 text-2xl text-white"
            aria-label="Kapat"
          >
            ✕
          </button>
          <div
            className="relative h-[80vh] w-full max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={src}
              alt={alt}
              fill
              className="object-contain"
              sizes="100vw"
            />
          </div>
        </div>
      )}
    </>
  );
}
