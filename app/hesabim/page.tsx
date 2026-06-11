"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import { useAuth } from "@/lib/AuthContext";
import { authHeaders, getAccessToken } from "@/lib/api-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import { translateAuthError, validatePassword } from "@/lib/auth-utils";
import type { SavedAddress } from "@/types/store";

function PasswordInput({
  id,
  label,
  value,
  onChange,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={id} className="text-xs text-neutral-500">
        {label}
      </label>
      <div className="relative mt-1">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          className="w-full border border-neutral-300 px-4 py-3 pr-11 text-sm outline-none focus:border-black"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors hover:text-black"
          aria-label={visible ? "Şifreyi gizle" : "Şifreyi göster"}
        >
          {visible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}

type Tab = "profil" | "adresler" | "sifre";

const TABS: { id: Tab; label: string }[] = [
  { id: "profil", label: "Profil" },
  { id: "adresler", label: "Adreslerim" },
  { id: "sifre", label: "Şifre Değiştir" },
];

const emptyAddressForm = {
  label: "",
  fullName: "",
  phone: "",
  city: "",
  district: "",
  streetAddress: "",
  postalCode: "",
  isDefault: false,
};

export default function HesabimPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  const [activeTab, setActiveTab] = useState<Tab>("profil");
  const [fullName, setFullName] = useState("");
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [addressForm, setAddressForm] = useState(emptyAddressForm);
  const [addressMessage, setAddressMessage] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressLoadError, setAddressLoadError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  const loadAddresses = useCallback(async () => {
    const token = await getAccessToken(supabase);
    if (!token) return;

    setIsLoadingAddresses(true);
    setAddressLoadError(null);
    const response = await fetch("/api/addresses", {
      headers: authHeaders(token),
    });

    if (response.ok) {
      const data = (await response.json()) as { addresses: SavedAddress[] };
      setAddresses(data.addresses);
    } else {
      setAddressLoadError("Adresler yüklenemedi. Lütfen tekrar deneyin.");
    }
    setIsLoadingAddresses(false);
  }, [supabase]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(
        `/uye-girisi?redirect=${encodeURIComponent("/hesabim")}`,
      );
      return;
    }
    setFullName((user.user_metadata?.full_name as string | undefined) ?? "");
    void loadAddresses();
  }, [user, isLoading, router, loadAddresses]);

  async function handleProfileSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    if (!fullName.trim()) {
      setProfileError("Ad soyad zorunludur.");
      return;
    }
    setProfileError(null);
    setProfileMessage(null);
    setIsSavingProfile(true);

    const { error } = await supabase.auth.updateUser({
      data: { full_name: fullName.trim() },
    });

    setIsSavingProfile(false);
    if (error) {
      setProfileError("Profil güncellenemedi.");
      return;
    }
    setProfileMessage("Profil bilgileriniz güncellendi.");
  }

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setAddressMessage(null);
    setAddressError(null);

    const token = await getAccessToken(supabase);
    if (!token) {
      setAddressError("Oturum süresi dolmuş. Lütfen tekrar giriş yapın.");
      return;
    }

    const response = await fetch("/api/addresses", {
      method: "POST",
      headers: authHeaders(token),
      body: JSON.stringify({
        label: addressForm.label,
        fullName: addressForm.fullName,
        phone: addressForm.phone,
        city: addressForm.city,
        district: addressForm.district,
        streetAddress: addressForm.streetAddress,
        postalCode: addressForm.postalCode,
        isDefault: addresses.length === 0 ? true : addressForm.isDefault,
      }),
    });

    const data = (await response.json()) as { error?: string };

    if (!response.ok) {
      setAddressError(data.error ?? "Adres kaydedilemedi.");
      return;
    }

    setAddressForm(emptyAddressForm);
    setAddressMessage("Adres kaydedildi.");
    await loadAddresses();
  }

  async function handleSetDefault(addressId: string) {
    const token = await getAccessToken(supabase);
    if (!token) return;

    setAddressError(null);
    const response = await fetch(`/api/addresses/${addressId}`, {
      method: "PATCH",
      headers: authHeaders(token),
      body: JSON.stringify({ isDefault: true }),
    });

    if (!response.ok) {
      setAddressError("Varsayılan adres güncellenemedi.");
      return;
    }

    await loadAddresses();
  }

  async function handleDeleteAddress(addressId: string) {
    const token = await getAccessToken(supabase);
    if (!token) return;

    setAddressError(null);
    const response = await fetch(`/api/addresses/${addressId}`, {
      method: "DELETE",
      headers: authHeaders(token),
    });

    if (!response.ok) {
      const data = (await response.json()) as { error?: string };
      setAddressError(data.error ?? "Adres silinemedi.");
      return;
    }

    await loadAddresses();
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    if (!user?.email) return;

    setPasswordError(null);
    setPasswordMessage(null);

    if (!currentPassword.trim()) {
      setPasswordError("Mevcut şifrenizi girin.");
      return;
    }

    const pwError = validatePassword(newPassword);
    if (pwError) {
      setPasswordError(pwError);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Şifreler eşleşmiyor.");
      return;
    }
    if (currentPassword === newPassword) {
      setPasswordError("Yeni şifre mevcut şifreden farklı olmalıdır.");
      return;
    }

    setIsSavingPassword(true);

    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: currentPassword,
    });

    if (reauthError) {
      setIsSavingPassword(false);
      setPasswordError(
        reauthError.message === "Invalid login credentials"
          ? "Mevcut şifre hatalı."
          : translateAuthError(reauthError.message),
      );
      return;
    }

    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setIsSavingPassword(false);

    if (error) {
      setPasswordError(
        error.message.includes("same")
          ? "Yeni şifre mevcut şifreden farklı olmalıdır."
          : "Şifre güncellenemedi.",
      );
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setPasswordMessage("Şifreniz başarıyla güncellendi.");
  }

  if (isLoading || !user) {
    return (
      <div className="flex min-h-full items-center justify-center bg-white">
        <p className="text-sm text-neutral-500">Yükleniyor...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white text-black">
      <Navbar />

      <main className="mx-auto max-w-3xl px-6 py-12 lg:px-10">
        <h1 className="text-2xl font-light tracking-tight">Hesabım</h1>
        <p className="mt-1 text-sm text-neutral-500">{user.email}</p>

        <div className="mt-8 flex gap-2 border-b border-neutral-200">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`border-b-2 px-4 py-3 text-xs font-medium uppercase tracking-[0.15em] transition-colors ${
                activeTab === tab.id
                  ? "border-black text-black"
                  : "border-transparent text-neutral-400 hover:text-black"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          {activeTab === "profil" && (
            <form onSubmit={(e) => void handleProfileSave(e)} className="space-y-4">
              <div>
                <label htmlFor="fullName" className="text-xs text-neutral-500">
                  Ad Soyad
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>
              <div>
                <label className="text-xs text-neutral-500">E-posta</label>
                <p className="mt-1 border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm text-neutral-600">
                  {user.email}
                </p>
              </div>
              {profileError && (
                <p className="text-sm text-red-600">{profileError}</p>
              )}
              {profileMessage && (
                <p className="text-sm text-green-700">{profileMessage}</p>
              )}
              <button
                type="submit"
                disabled={isSavingProfile}
                className="border border-black bg-black px-8 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                {isSavingProfile ? "Kaydediliyor..." : "Kaydet"}
              </button>
            </form>
          )}

          {activeTab === "adresler" && (
            <div className="space-y-8">
              {addressLoadError && (
                <p className="border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {addressLoadError}
                </p>
              )}
              {isLoadingAddresses ? (
                <p className="text-sm text-neutral-500">Adresler yükleniyor...</p>
              ) : addresses.length > 0 ? (
                <div className="space-y-4">
                  {addresses.map((address) => (
                    <div
                      key={address.id}
                      className="border border-neutral-200 p-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="text-sm font-medium text-black">
                            {address.label}
                            {address.is_default && (
                              <span className="ml-2 text-xs text-neutral-500">
                                (Varsayılan)
                              </span>
                            )}
                          </p>
                          <p className="mt-1 text-sm text-neutral-600">
                            {address.full_name} · {address.phone}
                          </p>
                          <p className="mt-1 text-sm text-neutral-600">
                            {address.street_address}, {address.district}/
                            {address.city} {address.postal_code}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          {!address.is_default && (
                            <button
                              type="button"
                              onClick={() => void handleSetDefault(address.id)}
                              className="text-xs text-neutral-500 underline"
                            >
                              Varsayılan yap
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDeleteAddress(address.id)}
                            className="text-xs text-red-600 underline"
                          >
                            Sil
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : !addressLoadError ? (
                <p className="text-sm text-neutral-500">
                  Henüz kayıtlı adresiniz yok.
                </p>
              ) : null}

              <form
                onSubmit={(e) => void handleAddAddress(e)}
                className="space-y-4 border-t border-neutral-200 pt-8"
              >
                <h2 className="text-sm font-medium text-black">Yeni Adres Ekle</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="addr-label" className="text-xs text-neutral-500">
                      Adres Başlığı
                    </label>
                    <input
                      id="addr-label"
                      type="text"
                      placeholder="Ev, İş..."
                      value={addressForm.label}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, label: e.target.value }))
                      }
                      className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-fullName" className="text-xs text-neutral-500">
                      Ad Soyad
                    </label>
                    <input
                      id="addr-fullName"
                      type="text"
                      value={addressForm.fullName}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, fullName: e.target.value }))
                      }
                      className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-phone" className="text-xs text-neutral-500">
                      Telefon
                    </label>
                    <input
                      id="addr-phone"
                      type="tel"
                      placeholder="05XX XXX XX XX"
                      value={addressForm.phone}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, phone: e.target.value }))
                      }
                      className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-city" className="text-xs text-neutral-500">
                      İl
                    </label>
                    <input
                      id="addr-city"
                      type="text"
                      placeholder="İstanbul"
                      value={addressForm.city}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, city: e.target.value }))
                      }
                      className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-district" className="text-xs text-neutral-500">
                      İlçe
                    </label>
                    <input
                      id="addr-district"
                      type="text"
                      placeholder="Kadıköy"
                      value={addressForm.district}
                      onChange={(e) =>
                        setAddressForm((f) => ({ ...f, district: e.target.value }))
                      }
                      className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                  <div>
                    <label htmlFor="addr-postalCode" className="text-xs text-neutral-500">
                      Posta Kodu
                    </label>
                    <input
                      id="addr-postalCode"
                      type="text"
                      inputMode="numeric"
                      maxLength={5}
                      placeholder="34000"
                      value={addressForm.postalCode}
                      onChange={(e) =>
                        setAddressForm((f) => ({
                          ...f,
                          postalCode: e.target.value,
                        }))
                      }
                      className="mt-1 w-full border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="addr-street" className="text-xs text-neutral-500">
                    Açık Adres
                  </label>
                  <textarea
                    id="addr-street"
                    rows={3}
                    placeholder="Mahalle, sokak, bina no, daire..."
                    value={addressForm.streetAddress}
                    onChange={(e) =>
                      setAddressForm((f) => ({
                        ...f,
                        streetAddress: e.target.value,
                      }))
                    }
                    className="mt-1 w-full resize-none border border-neutral-300 px-4 py-3 text-sm outline-none focus:border-black"
                  />
                </div>
                {addressError && (
                  <p className="text-sm text-red-600">{addressError}</p>
                )}
                {addressMessage && (
                  <p className="text-sm text-green-700">{addressMessage}</p>
                )}
                <button
                  type="submit"
                  className="border border-black bg-black px-8 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800"
                >
                  Adres Ekle
                </button>
              </form>
            </div>
          )}

          {activeTab === "sifre" && (
            <form
              onSubmit={(e) => void handlePasswordChange(e)}
              className="max-w-md space-y-4"
            >
              <PasswordInput
                id="currentPassword"
                label="Mevcut Şifre"
                value={currentPassword}
                onChange={setCurrentPassword}
                autoComplete="current-password"
              />
              <PasswordInput
                id="newPassword"
                label="Yeni Şifre"
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
              />
              <PasswordInput
                id="confirmPassword"
                label="Yeni Şifre Tekrar"
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
              />
              <p className="text-xs text-neutral-400">
                En az 8 karakter, 1 büyük harf, 1 rakam
              </p>
              {passwordError && (
                <p className="text-sm text-red-600">{passwordError}</p>
              )}
              {passwordMessage && (
                <p className="text-sm text-green-700">{passwordMessage}</p>
              )}
              <button
                type="submit"
                disabled={isSavingPassword}
                className="border border-black bg-black px-8 py-3 text-xs font-medium uppercase tracking-[0.15em] text-white hover:bg-neutral-800 disabled:opacity-60"
              >
                {isSavingPassword ? "Güncelleniyor..." : "Şifreyi Güncelle"}
              </button>
            </form>
          )}
        </div>

        <Link
          href="/siparislerim"
          className="mt-12 inline-block text-xs uppercase tracking-[0.15em] text-neutral-500 underline underline-offset-4 hover:text-black"
        >
          Siparişlerime git →
        </Link>
      </main>

      <Footer />
    </div>
  );
}
