import Image from "next/image";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative flex min-h-[80vh] w-full items-center justify-center">
      <Image
        src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400"
        alt=""
        fill
        priority
        className="object-cover"
        sizes="100vw"
      />
      <div className="absolute inset-0 bg-black/40" />

      <div className="relative z-10 mx-auto max-w-7xl px-6 py-24 text-center lg:px-10 lg:py-32">
        <p className="mb-4 text-xs font-medium uppercase tracking-[0.3em] text-white/70">
          Yeni Sezon
        </p>
        <h1 className="text-4xl font-light leading-tight tracking-tight text-white sm:text-5xl lg:text-7xl">
          Zamansız Stil,
          <br />
          Modern Kesim
        </h1>
        <p className="mx-auto mt-6 max-w-md text-base leading-relaxed text-white/80 sm:text-lg">
          Her gün giyilebilen parçalarla gardırobunu yenile. Sade, şık ve
          konforlu koleksiyonumuzu keşfet.
        </p>
        <Link
          href="#koleksiyon"
          className="mt-10 inline-block bg-white px-10 py-4 text-xs font-medium uppercase tracking-[0.2em] text-black transition-colors hover:bg-white/90"
        >
          Koleksiyonu Keşfet
        </Link>
      </div>
    </section>
  );
}
