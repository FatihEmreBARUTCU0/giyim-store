import BrandLogo from "@/components/BrandLogo";

export default function AuthHeader() {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="flex h-16 items-center justify-center px-6">
        <BrandLogo>ATELİER</BrandLogo>
      </div>
    </header>
  );
}
