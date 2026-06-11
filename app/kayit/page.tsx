"use client";

import Link from "next/link";
import { useState } from "react";
import AuthHeader from "@/components/AuthHeader";
import { validateEmail, validatePassword } from "@/lib/auth-utils";

type SuccessState =
  | { type: "new"; email: string }
  | { type: "resent"; email: string }
  | { type: "exists"; email: string };

export default function KayitPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<SuccessState | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError("Ad soyad zorunludur.");
      return;
    }

    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      return;
    }

    const pwError = validatePassword(password);
    if (pwError) {
      setError(pwError);
      return;
    }

    if (password !== passwordConfirm) {
      setError("Şifreler eşleşmiyor.");
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    setIsLoading(true);
    try {
      const response = await fetch("/api/auth/kayit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: normalizedEmail,
          password,
        }),
      });

      const data = (await response.json()) as {
        error?: string;
        type?: "new" | "resent" | "exists";
        email?: string;
      };

      if (!response.ok) {
        if (response.status === 409 || data.type === "exists") {
          setSuccess({ type: "exists", email: normalizedEmail });
          return;
        }
        setError(
          data.error ??
            "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.",
        );
        return;
      }

      setSuccess({
        type: data.type === "resent" ? "resent" : "new",
        email: normalizedEmail,
      });
    } catch {
      setError(
        "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  if (success) {
    const messages = {
      new: {
        title: "E-postanızı Onaylayın",
        body: (
          <>
            <strong className="text-black">{success.email}</strong> adresine
            doğrulama linki gönderildi. Lütfen e-postanızı kontrol edin.
          </>
        ),
      },
      resent: {
        title: "Doğrulama Maili Tekrar Gönderildi",
        body: (
          <>
            <strong className="text-black">{success.email}</strong> adresiyle
            zaten bir hesap var. Doğrulama bağlantısı tekrar gönderildi —
            gelen kutunuzu kontrol edin.
          </>
        ),
      },
      exists: {
        title: "Bu E-posta Zaten Kayıtlı",
        body: (
          <>
            <strong className="text-black">{success.email}</strong> adresiyle
            bir hesap mevcut. Giriş yapmayı deneyin.
          </>
        ),
      },
    } as const;

    const msg = messages[success.type];

    const isExists = success.type === "exists";

    return (
      <div className="min-h-full bg-white">
        <AuthHeader />
        <div className="flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-sm border border-neutral-200 p-8 text-center">
          <div
            className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${
              isExists ? "bg-amber-50" : "bg-green-50"
            }`}
          >
            <svg
              className={`h-6 w-6 ${isExists ? "text-amber-600" : "text-green-600"}`}
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="m4.5 12.75 6 6 9-13.5"
              />
            </svg>
          </div>
          <h2 className="text-lg font-light tracking-tight text-black">
            {msg.title}
          </h2>
          <p className="mt-2 text-sm text-neutral-500 leading-relaxed">
            {msg.body}
          </p>
          {success.type !== "exists" && (
            <p className="mt-4 text-xs text-neutral-400">
              E-postayı göremiyorsanız spam/gereksiz klasörünü kontrol edin.
            </p>
          )}
          <Link
            href="/uye-girisi"
            className="mt-6 inline-block text-xs uppercase tracking-[0.15em] text-black underline underline-offset-4"
          >
            Giriş sayfasına dön
          </Link>
        </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white">
      <AuthHeader />
      <div className="flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm border border-neutral-200 p-8">
        <h1 className="select-none text-xl font-light tracking-tight text-black">
          Hesap Oluştur
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Siparişlerinizi takip etmek için üye olun.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="fullName" className="text-xs text-neutral-500">
              Ad Soyad
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              autoComplete="name"
              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label htmlFor="email" className="text-xs text-neutral-500">
              E-posta
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          <div>
            <label htmlFor="password" className="text-xs text-neutral-500">
              Şifre
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
            <p className="mt-1 text-xs text-neutral-400">
              En az 8 karakter, 1 büyük harf, 1 rakam
            </p>
          </div>

          <div>
            <label htmlFor="passwordConfirm" className="text-xs text-neutral-500">
              Şifre Tekrar
            </label>
            <input
              id="passwordConfirm"
              type="password"
              value={passwordConfirm}
              onChange={(e) => setPasswordConfirm(e.target.value)}
              required
              autoComplete="new-password"
              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
            />
          </div>

          {error && (
            <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full border border-black bg-black py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"
          >
            {isLoading ? "Kaydediliyor..." : "Kayıt Ol"}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-neutral-500">
          Zaten hesabın var mı?{" "}
          <Link
            href="/uye-girisi"
            className="text-black underline underline-offset-4"
          >
            Giriş Yap
          </Link>
        </p>
      </div>
      </div>
    </div>
  );
}
