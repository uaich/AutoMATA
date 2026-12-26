export const GUEST_SESSION_STORAGE_KEY = "automata:guest:v1";

export interface GuestSession {
  mode: "guest";
  createdAt: string;
}

export interface CredentialValidationResult {
  valid: boolean;
  field: "email" | "password" | null;
  error: string | null;
}

const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateSignInCredentials(
  email: string,
  password: string,
): CredentialValidationResult {
  const trimmedEmail = email.trim();
  if (!trimmedEmail) {
    return {
      valid: false,
      field: "email",
      error: "Please enter your email address.",
    };
  }
  if (!BASIC_EMAIL_PATTERN.test(trimmedEmail)) {
    return {
      valid: false,
      field: "email",
      error: "Please enter a valid email address.",
    };
  }
  if (!password.trim()) {
    return {
      valid: false,
      field: "password",
      error: "Please enter your password.",
    };
  }
  return { valid: true, field: null, error: null };
}

export function markGuestSession(
  storage?: Pick<Storage, "setItem">,
  now: Date = new Date(),
): GuestSession {
  const session: GuestSession = {
    mode: "guest",
    createdAt: now.toISOString(),
  };
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    target?.setItem(GUEST_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
  return session;
}

export function hasGuestSession(storage?: Pick<Storage, "getItem">): boolean {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const raw = target?.getItem(GUEST_SESSION_STORAGE_KEY);
    if (!raw) return false;
    const parsed: unknown = JSON.parse(raw);
    return (
      typeof parsed === "object" &&
      parsed !== null &&
      "mode" in parsed &&
      (parsed as { mode?: unknown }).mode === "guest"
    );
  } catch {
    return false;
  }
}
