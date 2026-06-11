import Link from "next/link";
import TrackedText from "@/components/TrackedText";

type BrandLogoProps = {
  children?: string;
  className?: string;
};

export default function BrandLogo({
  children = "Atelier",
  className = "",
}: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={`inline-block shrink-0 select-none text-sm font-medium uppercase text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-black ${className}`}
    >
      <TrackedText em="0.25em">{children}</TrackedText>
    </Link>
  );
}
