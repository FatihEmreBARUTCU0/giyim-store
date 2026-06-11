"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSearch } from "@/lib/SearchContext";

export default function NavbarSearch() {
  const { query, setQuery } = useSearch();
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname !== "/") setIsOpen(false);
  }, [pathname]);

  function handleChange(value: string) {
    setQuery(value);
    if (pathname !== "/") {
      router.push("/?scroll=koleksiyon");
    }
  }

  return (
    <div className="relative flex items-center">
      {!isOpen ? (
        <button
          type="button"
          aria-label="Ara"
          onClick={() => setIsOpen(true)}
          className="flex h-10 w-10 items-center justify-center text-black transition-colors hover:text-neutral-600"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="currentColor"
            className="h-5 w-5"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"
            />
          </svg>
        </button>
      ) : (
        <div className="flex items-center gap-2">
          <input
            type="search"
            value={query}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Ürün ara..."
            autoFocus
            className="w-36 border border-neutral-300 px-3 py-2 text-xs outline-none focus:border-black sm:w-48"
          />
          <button
            type="button"
            aria-label="Aramayı kapat"
            onClick={() => {
              setQuery("");
              setIsOpen(false);
            }}
            className="text-xs text-neutral-500 hover:text-black"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
