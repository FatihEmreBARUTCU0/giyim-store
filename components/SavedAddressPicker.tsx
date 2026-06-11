"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/lib/AuthContext";
import { authHeaders, getAccessToken } from "@/lib/api-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";
import type { SavedAddress } from "@/types/store";

export type CheckoutAddressForm = {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  district: string;
  streetAddress: string;
  postalCode: string;
};

type SavedAddressPickerProps = {
  onSelect: (data: Partial<CheckoutAddressForm>) => void;
};

export default function SavedAddressPicker({
  onSelect,
}: SavedAddressPickerProps) {
  const { user } = useAuth();
  const supabase = useMemo(() => createSupabaseBrowserClient(), []);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    async function loadAddresses() {
      setIsLoading(true);
      const token = await getAccessToken(supabase);
      if (!token) {
        setIsLoading(false);
        return;
      }

      const response = await fetch("/api/addresses", {
        headers: authHeaders(token),
      });

      if (response.ok) {
        const data = (await response.json()) as { addresses: SavedAddress[] };
        setAddresses(data.addresses);
        const defaultAddress =
          data.addresses.find((a) => a.is_default) ?? data.addresses[0];
        if (defaultAddress) {
          setSelectedId(defaultAddress.id);
          onSelect({
            fullName: defaultAddress.full_name,
            phone: defaultAddress.phone,
            city: defaultAddress.city,
            district: defaultAddress.district,
            streetAddress: defaultAddress.street_address,
            postalCode: defaultAddress.postal_code,
          });
        }
      }
      setIsLoading(false);
    }

    void loadAddresses();
  }, [user, supabase, onSelect]);

  function handleChange(addressId: string) {
    setSelectedId(addressId);
    const address = addresses.find((a) => a.id === addressId);
    if (!address) return;
    onSelect({
      fullName: address.full_name,
      phone: address.phone,
      city: address.city,
      district: address.district,
      streetAddress: address.street_address,
      postalCode: address.postal_code,
    });
  }

  if (!user || isLoading || addresses.length === 0) {
    if (user && !isLoading && addresses.length === 0) {
      return (
        <p className="mb-4 text-xs text-neutral-500">
          Kayıtlı adresiniz yok.{" "}
          <Link href="/hesabim" className="text-black underline">
            Hesabım
          </Link>{" "}
          sayfasından ekleyebilirsiniz.
        </p>
      );
    }
    return null;
  }

  return (
    <div className="mb-6">
      <label htmlFor="saved-address" className="text-xs text-neutral-500">
        Kayıtlı Adres Seç
      </label>
      <select
        id="saved-address"
        value={selectedId}
        onChange={(e) => handleChange(e.target.value)}
        className="mt-1 w-full border border-neutral-300 bg-white px-4 py-3 text-sm outline-none focus:border-black"
      >
        {addresses.map((address) => (
          <option key={address.id} value={address.id}>
            {address.label}
            {address.is_default ? " (Varsayılan)" : ""} — {address.district}/
            {address.city}
          </option>
        ))}
      </select>
    </div>
  );
}
