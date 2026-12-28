import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { getUserOnboardingCompleted } from "./onboarding-status";

function createMockSupabase(
  handler: () => Promise<{ data: { onboarding_completed_at?: string | null } | null; error: unknown }>,
): SupabaseClient {
  const maybeSingle = vi.fn(handler);
  const eq = vi.fn(() => ({ maybeSingle }));
  const select = vi.fn(() => ({ eq }));
  const from = vi.fn(() => ({ select }));
  return { from } as unknown as SupabaseClient;
}

describe("getUserOnboardingCompleted", () => {
  it("returns true when onboarding_completed_at is populated", async () => {
    const supabase = createMockSupabase(async () => ({
      data: { onboarding_completed_at: "2026-12-28T12:00:00.000Z" },
      error: null,
    }));

    await expect(getUserOnboardingCompleted(supabase, "user-1")).resolves.toBe(true);
  });

  it("returns false when profile row exists without onboarding_completed_at", async () => {
    const supabase = createMockSupabase(async () => ({
      data: { onboarding_completed_at: null },
      error: null,
    }));

    await expect(getUserOnboardingCompleted(supabase, "user-1")).resolves.toBe(false);
  });

  it("returns false when no profile row exists yet for a newly signed-up user", async () => {
    const supabase = createMockSupabase(async () => ({
      data: null,
      error: null,
    }));

    await expect(getUserOnboardingCompleted(supabase, "user-1")).resolves.toBe(false);
  });

  it("fails safe to true without throwing when Supabase returns a query error", async () => {
    const supabase = createMockSupabase(async () => ({
      data: null,
      error: { code: "42703", message: "column onboarding_completed_at does not exist" },
    }));

    await expect(getUserOnboardingCompleted(supabase, "user-1")).resolves.toBe(true);
  });

  it("fails safe to true without throwing when the query rejects", async () => {
    const supabase = createMockSupabase(async () => {
      throw new Error("network timeout");
    });

    await expect(getUserOnboardingCompleted(supabase, "user-1")).resolves.toBe(true);
  });
});
