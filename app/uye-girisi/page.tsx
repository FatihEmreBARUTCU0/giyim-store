"use client";



import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import AuthHeader from "@/components/AuthHeader";

import { authHeaders, getAccessToken } from "@/lib/api-auth";

import {

  isEmailConfirmed,

  translateAuthError,

  validateEmail,

} from "@/lib/auth-utils";

import { getMemberRedirect } from "@/lib/safe-redirect";

import { createSupabaseBrowserClient } from "@/lib/supabase-browser";



function UyeGirisiForm() {

  const router = useRouter();

  const searchParams = useSearchParams();

  const redirectTo = getMemberRedirect(searchParams.get("redirect"));

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);



  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);

  const [info, setInfo] = useState<string | null>(null);

  const [needsVerification, setNeedsVerification] = useState(false);

  const [isLoading, setIsLoading] = useState(false);

  const [isResending, setIsResending] = useState(false);



  async function linkGuestOrders() {

    const token = await getAccessToken(supabase);

    if (!token) return;



    await fetch("/api/orders/link", {

      method: "POST",

      headers: authHeaders(token),

    }).catch(() => undefined);

  }



  async function handleResendVerification() {

    const emailError = validateEmail(email);

    if (emailError) {

      setError(emailError);

      return;

    }



    setIsResending(true);

    setError(null);

    setInfo(null);



    try {

      const response = await fetch("/api/auth/dogrulama-tekrar", {

        method: "POST",

        headers: { "Content-Type": "application/json" },

        body: JSON.stringify({ email: email.trim().toLowerCase() }),

      });



      const data = (await response.json()) as { error?: string };



      if (!response.ok) {

        setError(

          data.error ??

            "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.",

        );

        return;

      }



      setInfo("Doğrulama maili gönderildi. Gelen kutunuzu kontrol edin.");

      setNeedsVerification(false);

    } finally {

      setIsResending(false);

    }

  }



  async function handleSubmit(e: React.FormEvent) {

    e.preventDefault();

    setError(null);

    setInfo(null);

    setNeedsVerification(false);



    const emailError = validateEmail(email);

    if (emailError) {

      setError(emailError);

      return;

    }



    setIsLoading(true);

    try {

      const { data, error: signInError } =

        await supabase.auth.signInWithPassword({

          email: email.trim().toLowerCase(),

          password,

        });



      if (signInError) {

        if (

          signInError.message.includes("Email not confirmed") ||

          signInError.message.includes("email_not_confirmed")

        ) {

          setNeedsVerification(true);

        }

        if (signInError.status === 429) {

          setError("Çok fazla deneme. Lütfen biraz bekleyin.");

        } else {

          setError(translateAuthError(signInError.message));

        }

        return;

      }



      if (!isEmailConfirmed(data.user?.email_confirmed_at)) {

        await supabase.auth.signOut();

        setNeedsVerification(true);

        setError(

          "E-postanız henüz doğrulanmamış. Lütfen gelen kutunuzu kontrol edin.",

        );

        return;

      }



      await linkGuestOrders();

      router.push(redirectTo);

      router.refresh();

    } finally {

      setIsLoading(false);

    }

  }



  return (
    <div className="min-h-full bg-white">
      <AuthHeader />
      <div className="flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm border border-neutral-200 p-8">

        <h1 className="select-none text-xl font-light tracking-tight text-black">
          Üye Girişi
        </h1>

        <p className="mt-2 text-sm text-neutral-500">

          Hesabınıza giriş yapın.

        </p>



        <form onSubmit={handleSubmit} className="mt-6 space-y-4">

          <div>

            <label htmlFor="login-email" className="text-xs text-neutral-500">

              E-posta

            </label>

            <input

              id="login-email"

              type="email"

              value={email}

              onChange={(e) => setEmail(e.target.value)}

              required

              autoComplete="email"

              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"

            />

          </div>



          <div>

            <label htmlFor="login-password" className="text-xs text-neutral-500">

              Şifre

            </label>

            <input

              id="login-password"

              type="password"

              value={password}

              onChange={(e) => setPassword(e.target.value)}

              required

              autoComplete="current-password"

              className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"

            />

          </div>



          {error && (

            <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">

              {error}

            </p>

          )}



          {info && (

            <p className="border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">

              {info}

            </p>

          )}



          {needsVerification && (

            <button

              type="button"

              onClick={() => void handleResendVerification()}

              disabled={isResending}

              className="w-full border border-neutral-300 py-3 text-xs font-medium uppercase tracking-[0.15em] text-black hover:border-black disabled:opacity-60"

            >

              {isResending

                ? "Gönderiliyor..."

                : "Doğrulama Mailini Tekrar Gönder"}

            </button>

          )}



          <button

            type="submit"

            disabled={isLoading}

            className="w-full border border-black bg-black py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"

          >

            {isLoading ? "Giriş yapılıyor..." : "Giriş Yap"}

          </button>

        </form>



        <p className="mt-6 text-center text-xs text-neutral-500">

          Hesabın yok mu?{" "}

          <Link

            href="/kayit"

            className="text-black underline underline-offset-4"

          >

            Kayıt Ol

          </Link>

        </p>

      </div>
      </div>
    </div>
  );
}

export default function UyeGirisiPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-full bg-white">
          <AuthHeader />
          <div className="flex items-center justify-center px-6 py-16">
            <p className="text-sm text-neutral-500">Yükleniyor...</p>
          </div>
        </div>
      }
    >

      <UyeGirisiForm />

    </Suspense>

  );

}


