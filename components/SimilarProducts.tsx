import ProductCard from "@/components/ProductCard";

type SimilarProduct = {
  id: string;
  name: string;
  price: number;
  stock: number;
  image_url: string | null;
};

type SimilarProductsProps = {
  products: SimilarProduct[];
};

export default function SimilarProducts({ products }: SimilarProductsProps) {
  if (products.length === 0) return null;

  return (
    <section className="mt-20 border-t border-neutral-200 pt-16">
      <p className="text-xs font-medium uppercase tracking-[0.3em] text-neutral-400">
        Benzer Ürünler
      </p>
      <h2 className="mt-2 text-2xl font-light tracking-tight text-black">
        Aynı Kategoriden
      </h2>
      <div className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {products.map((product) => (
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
    </section>
  );
}
