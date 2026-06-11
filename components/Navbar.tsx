"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import BrandLogo from "@/components/BrandLogo";
import NavbarSearch from "@/components/NavbarSearch";
import TrackedText from "@/components/TrackedText";
import { useCart } from "@/lib/CartContext";
import { useAuth } from "@/lib/AuthContext";
import { useWishlist } from "@/lib/WishlistContext";

function CartIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z" />
    </svg>
  );
}

function HeartIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="h-5 w-5" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
    </svg>
  );
}

export default function Navbar() {
  const { totalItems, isHydrated: isCartHydrated } = useCart();
  const { totalItems: wishlistCount, isHydrated } = useWishlist();
  const { user, isLoading, signOut } = useAuth();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    await signOut();
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <nav className="sticky top-0 z-50 border-b border-neutral-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-6 lg:px-10">
        <BrandLogo />

        <div className="flex items-center gap-2 sm:gap-4">
          <NavbarSearch />

          {!isLoading && (
            <div className="hidden items-center gap-3 sm:flex">
              {user ? (
                <>
                  <Link href="/hesabim" className="text-xs uppercase text-neutral-500 hover:text-black">
                    <TrackedText>Hesabım</TrackedText>
                  </Link>
                  <Link href="/siparislerim" className="text-xs uppercase text-neutral-500 hover:text-black">
                    <TrackedText>Siparişlerim</TrackedText>
                  </Link>
                  <button type="button" onClick={() => void handleSignOut()} className="text-xs uppercase text-neutral-500 hover:text-black">
                    <TrackedText>Çıkış</TrackedText>
                  </button>
                </>
              ) : (
                <Link href="/uye-girisi" className="text-xs uppercase text-neutral-500 hover:text-black">
                  <TrackedText>Giriş Yap</TrackedText>
                </Link>
              )}
            </div>
          )}

          <Link href="/favoriler" aria-label="Favoriler" className="relative flex h-10 w-10 items-center justify-center text-black hover:text-neutral-600">
            <HeartIcon />
            {isHydrated && wishlistCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black text-[10px] font-medium text-white">{wishlistCount}</span>
            )}
          </Link>

          <Link href="/sepet" aria-label="Sepet" className="relative flex h-10 w-10 items-center justify-center text-black hover:text-neutral-600">
            <CartIcon />
            {isCartHydrated && totalItems > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-black text-[10px] font-medium text-white">{totalItems}</span>
            )}
          </Link>

          <button type="button" aria-label="Menü" onClick={() => setMobileOpen((o) => !o)} className="flex h-10 w-10 items-center justify-center text-black sm:hidden">
            <MenuIcon />
          </button>
        </div>
      </div>

      {mobileOpen && !isLoading && (
        <div className="border-t border-neutral-200 bg-white px-6 py-4 sm:hidden">
          <div className="flex flex-col gap-3">
            {user ? (
              <>
                <Link href="/hesabim" onClick={() => setMobileOpen(false)} className="text-sm text-neutral-700">Hesabım</Link>
                <Link href="/siparislerim" onClick={() => setMobileOpen(false)} className="text-sm text-neutral-700">Siparişlerim</Link>
                <button type="button" onClick={() => void handleSignOut()} className="text-left text-sm text-neutral-700">Çıkış</button>
              </>
            ) : (
              <Link href="/uye-girisi" onClick={() => setMobileOpen(false)} className="text-sm text-neutral-700">Giriş Yap</Link>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
