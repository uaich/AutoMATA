export const GUEST_SESSION_STORAGE_KEY = "automata:guest:v1";
export const MIN_PASSWORD_LENGTH = 8;

export interface GuestSession {
  mode: "guest";
  createdAt: string;
  email?: string;
}

export interface CredentialValidationResult {
  valid: boolean;
  field: "email" | "password" | null;
  error: string | null;
}

export type EmailValidationResult = {
  valid: boolean;
  field: "email" | null;
  error: string | null;
};

export type SignUpField = "email" | "password" | "confirmPassword";

export interface SignUpValidationResult {
  valid: boolean;
  field: SignUpField | null;
  error: string | null;
}

export type PasswordResetField = "password" | "confirmPassword";

export interface PasswordResetValidationResult {
  valid: boolean;
  field: PasswordResetField | null;
  error: string | null;
}

const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmailAddress(email: string): EmailValidationResult {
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
  return { valid: true, field: null, error: null };
}

export function validateSignInCredentials(
  email: string,
  password: string,
): CredentialValidationResult {
  const emailResult = validateEmailAddress(email);
  if (!emailResult.valid) {
    return emailResult;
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

export function validatePasswordReset(
  password: string,
  confirmPassword: string,
): PasswordResetValidationResult {
  if (!password.trim()) {
    return {
      valid: false,
      field: "password",
      error: "Please enter a password.",
    };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      field: "password",
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`,
    };
  }
  if (!confirmPassword.trim()) {
    return {
      valid: false,
      field: "confirmPassword",
      error: "Please confirm your password.",
    };
  }
  if (password !== confirmPassword) {
    return {
      valid: false,
      field: "confirmPassword",
      error: "Passwords do not match.",
    };
  }
  return { valid: true, field: null, error: null };
}

export function validateSignUpCredentials(
  email: string,
  password: string,
  confirmPassword: string,
): SignUpValidationResult {
  const emailResult = validateEmailAddress(email);
  if (!emailResult.valid) {
    return emailResult;
  }
  return validatePasswordReset(password, confirmPassword);
}

export function markGuestSession(
  storage?: Pick<Storage, "setItem">,
  now: Date = new Date(),
  email?: string,
): GuestSession {
  const trimmedEmail = email?.trim();
  const session: GuestSession = trimmedEmail
    ? {
        mode: "guest",
        createdAt: now.toISOString(),
        email: trimmedEmail,
      }
    : {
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
