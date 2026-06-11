"use client";

import { getSafeRedirect } from "@/lib/safe-redirect";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const response = await fetch("/api/admin/verify", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setLoginError(data.error ?? "Şifre yanlış.");
        return;
      }

      const redirect = getSafeRedirect(searchParams.get("redirect"));
      router.push(redirect);
      router.refresh();
    } catch {
      setLoginError("Giriş yapılamadı.");
    } finally {
      setIsLoggingIn(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-white px-6 py-16">
      <div className="w-full max-w-sm border border-neutral-200 p-8">
        <h1 className="text-xl font-light tracking-tight">Admin Girişi</h1>
        <p className="mt-2 text-sm text-neutral-500">
          Devam etmek için admin şifresini girin.
        </p>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-password" className="text-xs text-neutral-500">
              Şifre
            </label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          {loginError && <p className="text-sm text-red-600">{loginError}</p>}

          <button
            type="submit"
            disabled={isLoggingIn || !password}
            className="w-full border border-black bg-black py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            {isLoggingIn ? "Giriş yapılıyor..." : "Giriş Yap"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-full items-center justify-center bg-white">
          <p className="text-sm text-neutral-500">Yükleniyor...</p>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
