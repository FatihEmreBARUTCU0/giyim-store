import type { ReactNode } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

type StaticPageLayoutProps = {
  title: string;
  children: ReactNode;
};

export default function StaticPageLayout({
  title,
  children,
}: StaticPageLayoutProps) {
  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-12 lg:px-10">
        <h1 className="text-2xl font-light tracking-tight">{title}</h1>
        <div className="mt-8 space-y-4 text-sm leading-relaxed text-neutral-600">
          {children}
        </div>
      </main>
      <Footer />
    </div>
  );
}
