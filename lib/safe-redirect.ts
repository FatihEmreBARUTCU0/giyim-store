const MEMBER_ALLOWED_PREFIXES = [
  "/",
  "/hesabim",
  "/siparislerim",
  "/sepet",
  "/odeme",
  "/favoriler",
  "/urun/",
];

function isSafeInternalPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//") || path.includes("://")) {
    return false;
  }
  const pathname = path.split("?")[0]?.split("#")[0];
  return Boolean(pathname?.startsWith("/"));
}

function sanitizePathname(path: string): string {
  return path.split("?")[0]?.split("#")[0] ?? "/";
}

/** Yalnızca dahili yolları kabul eder; open redirect'i engeller. */
export function getSafeRedirect(path: string | null | undefined): string {
  if (!path || !isSafeInternalPath(path)) {
    return "/admin";
  }

  if (path.startsWith("/giris")) {
    return "/admin";
  }

  return sanitizePathname(path);
}

/** Üye girişi sonrası güvenli yönlendirme. */
export function getMemberRedirect(path: string | null | undefined): string {
  if (!path || !isSafeInternalPath(path)) {
    return "/";
  }

  const pathname = sanitizePathname(path);

  if (
    pathname.startsWith("/giris") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/uye-girisi") ||
    pathname.startsWith("/kayit")
  ) {
    return "/";
  }

  const allowed = MEMBER_ALLOWED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix),
  );

  return allowed ? pathname : "/";
}

/** Güvenilir site kökeni — Origin header'ına güvenilmez. */
export function getSiteOrigin(): string {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (siteUrl) {
    try {
      const url = new URL(siteUrl);
      if (url.protocol === "http:" || url.protocol === "https:") {
        return url.origin;
      }
    } catch {
      // fall through
    }
  }

  if (process.env.NODE_ENV !== "production") {
    return "http://localhost:3000";
  }

  throw new Error("NEXT_PUBLIC_SITE_URL tanımlı değil.");
}

/** Kayıt e-postası doğrulama sonrası yönlendirme (sabit site kökeni). */
export function getSignupRedirectUrl(siteOrigin: string): string {
  try {
    const url = new URL(siteOrigin);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return "http://localhost:3000/uye-girisi";
    }
    return `${url.origin}/uye-girisi`;
  } catch {
    return "http://localhost:3000/uye-girisi";
  }
}