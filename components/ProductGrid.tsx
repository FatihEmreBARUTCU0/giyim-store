"use client";

import { useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import { useSearch } from "@/lib/SearchContext";

type Product = {
  id: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
  created_at: string;
  category_slug: string;
};

type CategoryFilter = "all" | "ust-giyim" | "alt-giyim" | "aksesuar";

type SortOption = "default" | "price-asc" | "price-desc" | "newest";

const CATEGORY_FILTERS: { value: CategoryFilter; label: string }[] = [
  { value: "all", label: "Tümü" },
  { value: "ust-giyim", label: "Üst Giyim" },
  { value: "alt-giyim", label: "Alt Giyim" },
  { value: "aksesuar", label: "Aksesuar" },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "default", label: "Varsayılan" },
  { value: "price-asc", label: "Fiyat: Düşükten Yükseğe" },
  { value: "price-desc", label: "Fiyat: Yüksekten Düşüğe" },
  { value: "newest", label: "En Yeni" },
];

type ProductGridProps = {
  products: Product[];
};

export default function ProductGrid({ products }: ProductGridProps) {
  const { query } = useSearch();
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [sort, setSort] = useState<SortOption>("default");

  const filteredProducts = useMemo(() => {
    const searchTerm = query.trim().toLowerCase();

    let result =
      category === "all"
        ? [...products]
        : products.filter((p) => p.category_slug === category);

    if (searchTerm) {
      result = result.filter((p) =>
        p.name.toLowerCase().includes(searchTerm),
      );
    }

    switch (sort) {
      case "price-asc":
        result.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        result.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        result.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
        );
        break;
      default:
        break;
    }

    return result;
  }, [products, category, sort, query]);

  return (
    <>
      <div className="mb-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
          {CATEGORY_FILTERS.map((filter) => {
            const isActive = category === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                onClick={() => setCategory(filter.value)}
                className={`shrink-0 border px-4 py-2 text-xs font-medium uppercase tracking-[0.15em] transition-colors ${
                  isActive
                    ? "border-black bg-black text-white"
                    : "border-neutral-300 bg-white text-black hover:border-black"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        <div className="shrink-0">
          <label htmlFor="sort" className="sr-only">
            Sıralama
          </label>
          <select
            id="sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortOption)}
            className="w-full border border-neutral-300 bg-white px-4 py-2 text-xs font-medium uppercase tracking-[0.1em] text-black outline-none transition-colors focus:border-black sm:w-auto"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredProducts.length === 0 ? (
        <p className="py-20 text-center text-sm text-neutral-400">
          {query.trim()
            ? `"${query.trim()}" için ürün bulunamadı.`
            : "Bu kategoride ürün bulunamadı."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => (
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
    </>
  );
}
