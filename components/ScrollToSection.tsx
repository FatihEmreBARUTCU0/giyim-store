"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

export default function ScrollToSection() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const target = searchParams.get("scroll");
    if (!target) return;

    const element = document.getElementById(target);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [searchParams]);

  return null;
}
