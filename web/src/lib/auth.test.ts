import { describe, expect, it } from "vitest";
import {
  GUEST_SESSION_STORAGE_KEY,
  hasGuestSession,
  markGuestSession,
  validateSignInCredentials,
} from "./auth";

describe("sign-in credential validation and guest session helpers", () => {
  it("validates email and password fields with targeted errors", () => {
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

  it("persists and detects a guest session safely", () => {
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
