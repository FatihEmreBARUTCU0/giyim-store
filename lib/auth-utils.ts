const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return "E-posta zorunludur.";
  if (!EMAIL_PATTERN.test(trimmed)) return "Geçerli bir e-posta adresi girin.";
  return null;
}

export function validatePassword(pw: string): string | null {
  if (pw.length < 8) return "Şifre en az 8 karakter olmalıdır.";
  if (!/[A-Z]/.test(pw)) return "Şifre en az bir büyük harf içermelidir.";
  if (!/[0-9]/.test(pw)) return "Şifre en az bir rakam içermelidir.";
  return null;
}

export function isEmailConfirmed(
  emailConfirmedAt: string | null | undefined,
): boolean {
  return Boolean(emailConfirmedAt);
}

/** Supabase duplicate kayıtta identities boş döner — hata üretmez. */
export function isDuplicateSignUp(
  identities: { id: string }[] | undefined,
): boolean {
  return !identities || identities.length === 0;
}

export function translateAuthError(message: string): string {
  if (message.includes("Error sending confirmation email")) {
    return "E-posta gönderilemedi. Lütfen e-posta adresinizi kontrol edin veya daha sonra tekrar deneyin.";
  }
  if (
    message.includes("already registered") ||
    message.includes("User already registered")
  ) {
    return "Bu e-posta adresi zaten kayıtlı.";
  }
  if (message.includes("Email not confirmed") || message.includes("email_not_confirmed")) {
    return "E-postanız henüz doğrulanmamış. Lütfen gelen kutunuzu kontrol edin.";
  }
  if (message.includes("Invalid login credentials")) {
    return "E-posta veya şifre hatalı.";
  }
  return message;
}
