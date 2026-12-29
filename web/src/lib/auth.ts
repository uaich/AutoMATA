export const GUEST_SESSION_STORAGE_KEY = "automata:guest:v1";
export const MIN_PASSWORD_LENGTH = 8;

export const EDU_SIGNUP_ERROR =
  "University (.edu) emails cannot be used to create a guest account. Please sign in using your university instead.";
export const EDU_SIGNIN_ERROR =
  "University (.edu) emails cannot log into a guest account. Please sign in using your university instead.";
export const EDU_FORGOT_ERROR =
  "University (.edu) accounts sign in through your university, not a guest password. Please sign in using your university instead.";

export interface GuestSession {
  mode: "guest";
  createdAt: string;
  email?: string;
}

export interface CredentialValidationResult {
  valid: boolean;
  field: "email" | "password" | null;
  error: string | null;
  code?: "edu_email";
}

export type EmailValidationResult = {
  valid: boolean;
  field: "email" | null;
  error: string | null;
  code?: "edu_email";
};

export type PasswordRequirementKey =
  | "length"
  | "uppercase"
  | "lowercase"
  | "number"
  | "symbol";

export interface PasswordRequirementCheck {
  key: PasswordRequirementKey;
  label: string;
  met: boolean;
}

export type SignUpField = "email" | "password" | "confirmPassword";

export interface SignUpValidationResult {
  valid: boolean;
  field: SignUpField | null;
  error: string | null;
  code?: "edu_email";
}

export type PasswordResetField = "password" | "confirmPassword";

export interface PasswordResetValidationResult {
  valid: boolean;
  field: PasswordResetField | null;
  error: string | null;
}

const BASIC_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_PATTERN = /[A-Z]/;
const LOWERCASE_PATTERN = /[a-z]/;
const NUMBER_PATTERN = /[0-9]/;
const SYMBOL_PATTERN = /[^A-Za-z0-9\s]/;

export function isEduEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.lastIndexOf("@");
  if (atIndex === -1) return false;
  const domain = trimmed.slice(atIndex + 1);
  return domain.length > 4 && domain.endsWith(".edu");
}

export function getPasswordRequirements(password: string): PasswordRequirementCheck[] {
  return [
    {
      key: "length",
      label: `At least ${MIN_PASSWORD_LENGTH} characters`,
      met: password.length >= MIN_PASSWORD_LENGTH,
    },
    {
      key: "uppercase",
      label: "Uppercase letter (A–Z)",
      met: UPPERCASE_PATTERN.test(password),
    },
    {
      key: "lowercase",
      label: "Lowercase letter (a–z)",
      met: LOWERCASE_PATTERN.test(password),
    },
    {
      key: "number",
      label: "Number (0–9)",
      met: NUMBER_PATTERN.test(password),
    },
    {
      key: "symbol",
      label: "Symbol (!@#$…)",
      met: SYMBOL_PATTERN.test(password),
    },
  ];
}

export function isStrongPassword(password: string): boolean {
  return getPasswordRequirements(password).every((rule) => rule.met);
}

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

export function validateForgotPasswordEmail(email: string): EmailValidationResult {
  const base = validateEmailAddress(email);
  if (!base.valid) return base;
  if (isEduEmail(email)) {
    return {
      valid: false,
      field: "email",
      error: EDU_FORGOT_ERROR,
      code: "edu_email",
    };
  }
  return base;
}

export function validateSignInCredentials(
  email: string,
  password: string,
): CredentialValidationResult {
  const emailResult = validateEmailAddress(email);
  if (!emailResult.valid) {
    return emailResult;
  }
  if (isEduEmail(email)) {
    return {
      valid: false,
      field: "email",
      error: EDU_SIGNIN_ERROR,
      code: "edu_email",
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
  if (!isStrongPassword(password)) {
    return {
      valid: false,
      field: "password",
      error:
        "Password must include an uppercase letter, a lowercase letter, a number, and a symbol.",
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
  if (isEduEmail(email)) {
    return {
      valid: false,
      field: "email",
      error: EDU_SIGNUP_ERROR,
      code: "edu_email",
    };
  }
  return validatePasswordReset(password, confirmPassword);
}

export function sanitizeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/dashboard",
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}

export function formatSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes(".edu")) {
    return message;
  }
  if (lower.includes("invalid login credentials")) {
    return "Invalid email or password. Check your credentials or create a guest account.";
  }
  if (lower.includes("user already registered") || lower.includes("already been registered")) {
    return "An account with this email already exists. Sign in instead.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address from your inbox before signing in.";
  }
  if (lower.includes("unsupported provider") || lower.includes("provider is not enabled")) {
    return "This external sign-in provider is not enabled in Supabase yet.";
  }
  if (lower.includes("same password") || lower.includes("different from the old password")) {
    return "Your new password must be different from your current password.";
  }
  if (lower.includes("rate limit")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  return message;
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

export function clearGuestSession(storage?: Pick<Storage, "removeItem">): void {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    target?.removeItem(GUEST_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors cleanly.
  }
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
