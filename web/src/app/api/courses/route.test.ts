import type { SupabaseClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "./route";

vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(),
}));

import { createServerSupabaseClient } from "@/lib/supabase/server";

const mockedCreateServerSupabaseClient = vi.mocked(createServerSupabaseClient);

function buildJsonPost(body: unknown): NextRequest {
  return new Request("http://127.0.0.1:3000/api/courses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }) as unknown as NextRequest;
}

function buildMultipartPost(form: FormData): NextRequest {
  return new Request("http://127.0.0.1:3000/api/courses", {
    method: "POST",
    body: form,
  }) as unknown as NextRequest;
}

describe("/api/courses route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 503 when Supabase is unconfigured", async () => {
    mockedCreateServerSupabaseClient.mockResolvedValue(null);
    expect((await GET()).status).toBe(503);
    expect((await POST(buildJsonPost({}))).status).toBe(503);
  });

  it("returns 401 when unauthenticated", async () => {
    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
      },
    } as unknown as SupabaseClient);

    expect((await GET()).status).toBe(401);
    expect((await POST(buildJsonPost({}))).status).toBe(401);
  });

  it("returns 400 when required fields or acknowledgement are missing", async () => {
    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "user-1", email: "ada@example.com", user_metadata: {} },
          },
          error: null,
        }),
      },
    } as unknown as SupabaseClient);

    const res = await POST(
      buildJsonPost({
        title: "Linear Algebra",
        description: "Vectors and eigenvalues",
        difficulty: "beginner",
        acknowledgedTerms: false,
      }),
    );
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.field).toBe("acknowledgedTerms");
  });

  it("rejects spoofed thumbnail bytes before uploading", async () => {
    const upload = vi.fn();
    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: { id: "user-1", email: "ada@example.com", user_metadata: {} },
          },
          error: null,
        }),
      },
      storage: {
        from: () => ({ upload }),
      },
    } as unknown as SupabaseClient);

    const form = new FormData();
    form.set("title", "Linear Algebra");
    form.set("description", "Matrices and vector spaces.");
    form.set("difficulty", "intermediate");
    form.set("acknowledgedTerms", "true");
    form.set(
      "thumbnail",
      new File([new TextEncoder().encode("not a real png")], "fake.png", {
        type: "image/png",
      }),
    );

    const res = await POST(buildMultipartPost(form));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.field).toBe("thumbnail");
    expect(upload).not.toHaveBeenCalled();
  });

  it("uploads valid PNG thumbnail, inserts course row, and returns 201", async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const remove = vi.fn().mockResolvedValue({ error: null });
    const getPublicUrl = vi.fn((path: string) => ({
      data: { publicUrl: `https://example.supabase.co/storage/v1/object/public/course-thumbnails/${path}` },
    }));

    const single = vi.fn().mockResolvedValue({
      data: {
        id: "course-123",
        creator_id: "user-1",
        creator_name: "Ada Lovelace",
        title: "Linear Algebra",
        description: "Matrices and vector spaces.",
        difficulty: "advanced",
        thumbnail_path: "user-1/course-123.png",
        thumbnail_url:
          "https://example.supabase.co/storage/v1/object/public/course-thumbnails/user-1/course-123.png",
        created_at: "2026-12-30T00:00:00.000Z",
      },
      error: null,
    });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));

    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "ada@example.com",
              user_metadata: { full_name: "Ada Lovelace" },
            },
          },
          error: null,
        }),
      },
      storage: {
        from: () => ({ upload, remove, getPublicUrl }),
      },
      from: vi.fn(() => ({ insert })),
    } as unknown as SupabaseClient);

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const form = new FormData();
    form.set("title", "Linear Algebra");
    form.set("description", "Matrices and vector spaces.");
    form.set("difficulty", "advanced");
    form.set("acknowledgedTerms", "true");
    form.set("thumbnail", new File([pngBytes], "cover.png", { type: "image/png" }));

    const res = await POST(buildMultipartPost(form));
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.ok).toBe(true);
    expect(json.course.title).toBe("Linear Algebra");
    expect(json.course.difficulty).toBe("advanced");
    expect(upload).toHaveBeenCalledTimes(1);
    expect(remove).not.toHaveBeenCalled();
  });

  it("removes uploaded thumbnail if course DB insert fails", async () => {
    const upload = vi.fn().mockResolvedValue({ error: null });
    const remove = vi.fn().mockResolvedValue({ error: null });
    const getPublicUrl = vi.fn((path: string) => ({
      data: { publicUrl: `https://example.supabase.co/${path}` },
    }));
    const single = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "insert failed" },
    });
    const select = vi.fn(() => ({ single }));
    const insert = vi.fn(() => ({ select }));

    mockedCreateServerSupabaseClient.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "ada@example.com",
              user_metadata: { full_name: "Ada Lovelace" },
            },
          },
          error: null,
        }),
      },
      storage: {
        from: () => ({ upload, remove, getPublicUrl }),
      },
      from: vi.fn(() => ({ insert })),
    } as unknown as SupabaseClient);

    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]);
    const form = new FormData();
    form.set("title", "Linear Algebra");
    form.set("description", "Matrices and vector spaces.");
    form.set("difficulty", "beginner");
    form.set("acknowledgedTerms", "true");
    form.set("thumbnail", new File([pngBytes], "cover.png", { type: "image/png" }));

    const res = await POST(buildMultipartPost(form));
    expect(res.status).toBe(500);
    expect(remove).toHaveBeenCalledTimes(1);
  });
});
