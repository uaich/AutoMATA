import { describe, expect, it } from "vitest";
import {
  GUEST_SESSION_STORAGE_KEY,
  hasGuestSession,
  markGuestSession,
  validateEmailAddress,
  validatePasswordReset,
  validateSignInCredentials,
  validateSignUpCredentials,
} from "./auth";

describe("auth validation and guest session helpers", () => {
  it("validates email addresses for forgot-password and auth forms", () => {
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

    expect(validateEmailAddress("  boilermaker@purdue.edu ")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("validates sign-in email and password fields with targeted errors", () => {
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

    expect(validateSignInCredentials("boilermaker@purdue.edu", "   ")).toEqual({
      valid: false,
      field: "password",
      error: "Please enter your password.",
    });

    expect(validateSignInCredentials("  boilermaker@purdue.edu  ", "calc261")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("validates sign-up credentials including password length and confirmation match", () => {
    expect(validateSignUpCredentials("", "calculus261", "calculus261")).toEqual({
      valid: false,
      field: "email",
      error: "Please enter your email address.",
    });

    expect(validateSignUpCredentials("boilermaker@purdue.edu", "", "")).toEqual({
      valid: false,
      field: "password",
      error: "Please enter a password.",
    });

    expect(validateSignUpCredentials("boilermaker@purdue.edu", "short", "short")).toEqual({
      valid: false,
      field: "password",
      error: "Password must be at least 8 characters.",
    });

    expect(validateSignUpCredentials("boilermaker@purdue.edu", "calculus261", "")).toEqual({
      valid: false,
      field: "confirmPassword",
      error: "Please confirm your password.",
    });

    expect(
      validateSignUpCredentials("boilermaker@purdue.edu", "calculus261", "calculus262"),
    ).toEqual({
      valid: false,
      field: "confirmPassword",
      error: "Passwords do not match.",
    });

    expect(
      validateSignUpCredentials("boilermaker@purdue.edu", "calculus261", "calculus261"),
    ).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("validates password reset fields independently", () => {
    expect(validatePasswordReset("1234567", "1234567")).toEqual({
      valid: false,
      field: "password",
      error: "Password must be at least 8 characters.",
    });

    expect(validatePasswordReset("vectorcalc", "vectorcal")).toEqual({
      valid: false,
      field: "confirmPassword",
      error: "Passwords do not match.",
    });

    expect(validatePasswordReset("vectorcalc", "vectorcalc")).toEqual({
      valid: true,
      field: null,
      error: null,
    });
  });

  it("persists and detects a guest session safely with optional email", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
    };

    expect(hasGuestSession(storage)).toBe(false);

    const fixedDate = new Date("2026-12-26T12:00:00.000Z");
    const session = markGuestSession(storage, fixedDate);
    expect(session).toEqual({
      mode: "guest",
      createdAt: "2026-12-26T12:00:00.000Z",
    });
    expect(hasGuestSession(storage)).toBe(true);

    const sessionWithEmail = markGuestSession(storage, fixedDate, "  student@purdue.edu ");
    expect(sessionWithEmail).toEqual({
      mode: "guest",
      createdAt: "2026-12-26T12:00:00.000Z",
      email: "student@purdue.edu",
    });
    expect(hasGuestSession(storage)).toBe(true);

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
    };

    expect(() => markGuestSession(throwingStorage)).not.toThrow();
    expect(hasGuestSession(throwingStorage)).toBe(false);
  });
});
