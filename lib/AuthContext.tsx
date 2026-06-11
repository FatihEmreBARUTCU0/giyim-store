"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import { isEmailConfirmed } from "@/lib/auth-utils";
import { createSupabaseBrowserClient } from "@/lib/supabase-browser";

function getVerifiedUser(user: User | null | undefined): User | null {
  if (!user || !isEmailConfirmed(user.email_confirmed_at)) {
    return null;
  }
  return user;
}

type AuthContextValue = {
  user: User | null;
  isLoading: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const supabase = useMemo(() => createSupabaseBrowserClient(), []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      const verifiedUser = getVerifiedUser(session?.user);

      if (session?.user && !verifiedUser) {
        await supabase.auth.signOut();
      }

      setUser(verifiedUser);
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        const verifiedUser = getVerifiedUser(session?.user);

        if (session?.user && !verifiedUser) {
          await supabase.auth.signOut();
        }

        setUser(verifiedUser);
      },
    );

    return () => subscription.unsubscribe();
  }, [supabase]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
  }, [supabase]);

  const value = useMemo(
    () => ({ user, isLoading, signOut }),
    [user, isLoading, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
