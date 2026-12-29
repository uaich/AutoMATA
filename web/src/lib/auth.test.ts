import { describe, expect, it } from "vitest";
import {
  EDU_FORGOT_ERROR,
  EDU_SIGNIN_ERROR,
  EDU_SIGNUP_ERROR,
  GUEST_SESSION_STORAGE_KEY,
  clearGuestSession,
  formatSupabaseAuthError,
  getPasswordRequirements,
  hasGuestSession,
  isEduEmail,
  isStrongPassword,
  markGuestSession,
  sanitizeRedirectPath,
  validateEmailAddress,
  validateForgotPasswordEmail,
  validatePasswordReset,
  validateSignInCredentials,
  validateSignUpCredentials,
} from "./auth";

describe("auth validation, .edu blocking, and session helpers", () => {
  it("detects .edu email domains case-insensitively without false positives", () => {
    expect(isEduEmail("boilermaker@purdue.edu")).toBe(true);
    expect(isEduEmail("student@cs.purdue.edu")).toBe(true);
    expect(isEduEmail("  USER@MIT.EDU  ")).toBe(true);

    expect(isEduEmail("edu@gmail.com")).toBe(false);
    expect(isEduEmail("student@myedu.com")).toBe(false);
    expect(isEduEmail("alex@school.edu.au")).toBe(false);
    expect(isEduEmail("not-an-email")).toBe(false);
    expect(isEduEmail("user@.edu")).toBe(false);
  });

  it("validates email addresses and denies .edu on forgot-password", () => {
    expect(validateEmailAddress("   ")).toEqual({
      valid: false,
      field: "email",
      error: "Please enter your email address.",
    });

    expect(validateEmailAddress("purdue-student")).toEqual({
      valid: false,
      field: "email",
      error: "Please enter a valid email address.",
    });

    expect(validateForgotPasswordEmail("boilermaker@purdue.edu")).toEqual({
      valid: false,
      field: "email",
      error: EDU_FORGOT_ERROR,
      code: "edu_email",
    });

    expect(validateForgotPasswordEmail("  guest@gmail.com ")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("evaluates all five password complexity requirements live", () => {
    expect(getPasswordRequirements("").every((r) => !r.met)).toBe(true);
    expect(isStrongPassword("")).toBe(false);

    const partial = Object.fromEntries(
      getPasswordRequirements("calc261").map((r) => [r.key, r.met]),
    );
    expect(partial).toEqual({
      length: false,
      uppercase: false,
      lowercase: true,
      number: true,
      symbol: false,
    });

    expect(isStrongPassword("Calc2610")).toBe(false);
    expect(isStrongPassword("Calc261!")).toBe(true);
  });

  it("denies .edu emails when logging into a guest account and validates non-.edu credentials", () => {
    expect(validateSignInCredentials("", "secret")).toEqual({
      valid: false,
      field: "email",
      error: "Please enter your email address.",
    });

    expect(validateSignInCredentials("not-an-email", "secret")).toEqual({
      valid: false,
      field: "email",
      error: "Please enter a valid email address.",
    });

    expect(validateSignInCredentials("boilermaker@purdue.edu", "Calc261!")).toEqual({
      valid: false,
      field: "email",
      error: EDU_SIGNIN_ERROR,
      code: "edu_email",
    });

    expect(validateSignInCredentials("student@cs.purdue.EDU", "Calc261!")).toEqual({
      valid: false,
      field: "email",
      error: EDU_SIGNIN_ERROR,
      code: "edu_email",
    });

    expect(validateSignInCredentials("guest@gmail.com", "   ")).toEqual({
      valid: false,
      field: "password",
      error: "Please enter your password.",
    });

    expect(validateSignInCredentials("  guest@gmail.com  ", "Calc261!")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("denies .edu emails on sign-up and enforces password complexity + confirmation match", () => {
    expect(validateSignUpCredentials("boilermaker@purdue.edu", "Calc261!", "Calc261!")).toEqual({
      valid: false,
      field: "email",
      error: EDU_SIGNUP_ERROR,
      code: "edu_email",
    });

    expect(validateSignUpCredentials("guest@gmail.com", "", "")).toEqual({
      valid: false,
      field: "password",
      error: "Please enter a password.",
    });

    expect(validateSignUpCredentials("guest@gmail.com", "Ca1!", "Ca1!")).toEqual({
      valid: false,
      field: "password",
      error: "Password must be at least 8 characters.",
    });

    expect(validateSignUpCredentials("guest@gmail.com", "calculus261", "calculus261")).toEqual({
      valid: false,
      field: "password",
      error:
        "Password must include an uppercase letter, a lowercase letter, a number, and a symbol.",
    });

    expect(validateSignUpCredentials("guest@gmail.com", "Calc261!", "")).toEqual({
      valid: false,
      field: "confirmPassword",
      error: "Please confirm your password.",
    });

    expect(validateSignUpCredentials("guest@gmail.com", "Calc261!", "Calc262!")).toEqual({
      valid: false,
      field: "confirmPassword",
      error: "Passwords do not match.",
    });

    expect(validateSignUpCredentials("guest@gmail.com", "Calc261!", "Calc261!")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("validates password reset fields with the same complexity requirements", () => {
    expect(validatePasswordReset("1234567", "1234567")).toEqual({
      valid: false,
      field: "password",
      error: "Password must be at least 8 characters.",
    });

    expect(validatePasswordReset("vectorcalc", "vectorcalc")).toEqual({
      valid: false,
      field: "password",
      error:
        "Password must include an uppercase letter, a lowercase letter, a number, and a symbol.",
    });

    expect(validatePasswordReset("Vector261!", "Vector262!")).toEqual({
      valid: false,
      field: "confirmPassword",
      error: "Passwords do not match.",
    });

    expect(validatePasswordReset("Vector261!", "Vector261!")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("sanitizes auth redirect paths and formats Supabase error messages", () => {
    expect(sanitizeRedirectPath("/reset-password")).toBe("/reset-password");
    expect(sanitizeRedirectPath("/practice?problem=ma261-01-chain-rule")).toBe(
      "/practice?problem=ma261-01-chain-rule",
    );
    expect(sanitizeRedirectPath("https://evil.example/phish")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example")).toBe("/dashboard");
    expect(sanitizeRedirectPath(null, "/signin")).toBe("/signin");

    expect(formatSupabaseAuthError("Invalid login credentials")).toContain(
      "Invalid email or password",
    );
    expect(formatSupabaseAuthError("User already registered")).toContain("already exists");
    expect(formatSupabaseAuthError(EDU_SIGNUP_ERROR)).toBe(EDU_SIGNUP_ERROR);
  });

  it("persists, detects, and clears a guest session safely", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
      removeItem: (key: string) => void map.delete(key),
    };

    expect(hasGuestSession(storage)).toBe(false);

    const fixedDate = new Date("2026-12-26T12:00:00.000Z");
    const session = markGuestSession(storage, fixedDate);
    expect(session).toEqual({
      mode: "guest",
      createdAt: "2026-12-26T12:00:00.000Z",
    });
    expect(hasGuestSession(storage)).toBe(true);

    const sessionWithEmail = markGuestSession(storage, fixedDate, "  guest@gmail.com ");
    expect(sessionWithEmail).toEqual({
      mode: "guest",
      createdAt: "2026-12-26T12:00:00.000Z",
      email: "guest@gmail.com",
    });

    clearGuestSession(storage);
    expect(hasGuestSession(storage)).toBe(false);

    map.set(GUEST_SESSION_STORAGE_KEY, "{corrupted");
    expect(hasGuestSession(storage)).toBe(false);
  });

  it("tolerates restricted storage without throwing", () => {
    const throwingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {
        throw new Error("SecurityError");
      },
    };

    expect(() => markGuestSession(throwingStorage)).not.toThrow();
    expect(() => clearGuestSession(throwingStorage)).not.toThrow();
    expect(hasGuestSession(throwingStorage)).toBe(false);
  });
});
