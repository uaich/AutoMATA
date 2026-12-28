import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(),
}));

import { createServerSupabaseClient } from "@/lib/supabase/server";

const mockedCreateServerSupabaseClient = vi.mocked(createServerSupabaseClient);

function buildPostRequest(body: unknown): NextRequest {
  return new Request("http://127.0.0.1:3000/api/onboarding", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  }) as unknown as NextRequest;
}

const VALID_BODY = {
  fullName: "  Ada Lovelace  ",
  hopesAndWhy: "  Master vector calculus and feel confident for Exam 2.  ",
  aspiration: "  Aerospace engineer  ",
  aspirationWhy: "  I want to design propulsion systems for deep-space missions.  ",
};

describe("/api/onboarding route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 503 when Supabase is not configured", async () => {
    mockedCreateServerSupabaseClient.mockResolvedValue(null);

    const postRes = await POST(buildPostRequest(VALID_BODY));
    expect(postRes.status).toBe(503);
    const postJson = await postRes.json();
    expect(postJson.error).toMatch(/not configured/i);

    const getRes = await GET();
    expect(getRes.status).toBe(503);
  });

  it("returns 401 when the request is unauthenticated or getUser throws", async () => {
    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as unknown as SupabaseClient);

    const res1 = await POST(buildPostRequest(VALID_BODY));
    expect(res1.status).toBe(401);
    expect(await res1.json()).toEqual({ error: "Authentication required." });

    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockRejectedValue(new Error("auth unreachable")),
      },
    } as unknown as SupabaseClient);

    const res2 = await POST(buildPostRequest(VALID_BODY));
    expect(res2.status).toBe(401);
  });

  it("returns 400 on malformed JSON or invalid onboarding fields", async () => {
    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "user-123", email: "ada@example.com", user_metadata: {} },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient);

    const badJsonRes = await POST(buildPostRequest("{not-valid-json"));
    expect(badJsonRes.status).toBe(400);
    expect(await badJsonRes.json()).toEqual({
      error: "Invalid JSON request body.",
      field: null,
    });

    const missingFieldRes = await POST(
      buildPostRequest({
        ...VALID_BODY,
        aspiration: "   ",
      }),
    );
    expect(missingFieldRes.status).toBe(400);
    const missingFieldJson = await missingFieldRes.json();
    expect(missingFieldJson.field).toBe("aspiration");
    expect(missingFieldJson.error).toBeTruthy();
  });

  it("upserts public.profiles, syncs full_name metadata, and returns 200 on valid submission", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const from = vi.fn(() => ({ upsert }));
    const updateUser = vi.fn().mockResolvedValue({ data: { user: {} }, error: null });

    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-123",
              email: "ada@example.com",
              user_metadata: { account_type: "guest" },
            },
          },
          error: null,
        }),
        updateUser,
      },
      from,
    } as unknown as SupabaseClient);

    const res = await POST(buildPostRequest(VALID_BODY));
    expect(res.status).toBe(200);

    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.profile.fullName).toBe("Ada Lovelace");
    expect(typeof json.profile.onboardingCompletedAt).toBe("string");

    expect(from).toHaveBeenCalledWith("profiles");
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "user-123",
        email: "ada@example.com",
        account_type: "guest",
        full_name: "Ada Lovelace",
        hopes_and_why: "Master vector calculus and feel confident for Exam 2.",
        aspiration: "Aerospace engineer",
        aspiration_why: "I want to design propulsion systems for deep-space missions.",
        onboarding_completed_at: json.profile.onboardingCompletedAt,
      }),
      { onConflict: "id" },
    );

    expect(updateUser).toHaveBeenCalledWith({
      data: { full_name: "Ada Lovelace" },
    });
  });

  it("still returns 200 when metadata updateUser fails after profiles upsert succeeds", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const from = vi.fn(() => ({ upsert }));
    const updateUser = vi.fn().mockRejectedValue(new Error("metadata update failed"));

    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-456",
              email: "grace@purdue.edu",
              user_metadata: { account_type: "university" },
            },
          },
          error: null,
        }),
        updateUser,
      },
      from,
    } as unknown as SupabaseClient);

    const res = await POST(buildPostRequest(VALID_BODY));
    expect(res.status).toBe(200);
    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        account_type: "university",
      }),
      { onConflict: "id" },
    );
  });

  it("returns 500 when profiles upsert fails", async () => {
    const upsert = vi.fn().mockResolvedValue({
      error: { message: "permission denied" },
    });
    const from = vi.fn(() => ({ upsert }));

    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-789",
              email: "test@example.com",
              user_metadata: {},
            },
          },
          error: null,
        }),
        updateUser: vi.fn(),
      },
      from,
    } as unknown as SupabaseClient);

    const res = await POST(buildPostRequest(VALID_BODY));
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.error).toMatch(/could not save/i);
  });
});
