import { describe, expect, it } from "vitest";
import {
  buildOnboardingRedirect,
  getRouteRedirect,
  isAuthOnlyRoute,
  isOnboardingRoute,
  isProtectedRoute,
  sanitizePostAuthRedirect,
} from "./route-protection";

describe("route protection policy", () => {
  it("classifies protected, onboarding, and auth-only routes accurately", () => {
    expect(isProtectedRoute("/practice")).toBe(true);
    expect(isProtectedRoute("/practice/ma261")).toBe(true);
    expect(isProtectedRoute("/onboarding")).toBe(true);
    expect(isProtectedRoute("/onboarding/step-2")).toBe(true);
    expect(isProtectedRoute("/")).toBe(false);
    expect(isProtectedRoute("/signin")).toBe(false);
    expect(isProtectedRoute("/reset-password")).toBe(false);
    expect(isProtectedRoute("/api/onboarding")).toBe(false);

    expect(isOnboardingRoute("/onboarding")).toBe(true);
    expect(isOnboardingRoute("/onboarding/done")).toBe(true);
    expect(isOnboardingRoute("/practice")).toBe(false);

    expect(isAuthOnlyRoute("/signin")).toBe(true);
    expect(isAuthOnlyRoute("/login")).toBe(true);
    expect(isAuthOnlyRoute("/signup")).toBe(true);
    expect(isAuthOnlyRoute("/register")).toBe(true);
    expect(isAuthOnlyRoute("/forgot-password")).toBe(true);
    expect(isAuthOnlyRoute("/reset-password")).toBe(false);
    expect(isAuthOnlyRoute("/onboarding")).toBe(false);
    expect(isAuthOnlyRoute("/")).toBe(false);
    expect(isAuthOnlyRoute("/practice")).toBe(false);
  });

  it("redirects unauthenticated visitors on protected routes to /signin with preserved next path", () => {
    expect(getRouteRedirect("/practice", "", false)).toBe("/signin?next=%2Fpractice");
    expect(
      getRouteRedirect("/practice", "?problem=ma261-02-gradient-vector", false),
    ).toBe("/signin?next=%2Fpractice%3Fproblem%3Dma261-02-gradient-vector");

    expect(getRouteRedirect("/onboarding", "", false)).toBe("/signin?next=%2Fonboarding");
    expect(
      getRouteRedirect("/onboarding", "?next=%2Fpractice%3Fproblem%3Dma261-02", false),
    ).toBe("/signin?next=%2Fpractice%3Fproblem%3Dma261-02");
    expect(
      getRouteRedirect("/onboarding", "?next=%2Fonboarding", false),
    ).toBe("/signin?next=%2Fonboarding");
    expect(
      getRouteRedirect("/onboarding", "?next=https%3A%2F%2Fevil.example", false),
    ).toBe("/signin?next=%2Fonboarding");
    expect(
      getRouteRedirect("/onboarding", "?next=%2Fsignin", false),
    ).toBe("/signin?next=%2Fonboarding");
  });

  it("allows unauthenticated visitors on public, auth, callback, and API routes", () => {
    expect(getRouteRedirect("/", "", false)).toBeNull();
    expect(getRouteRedirect("/signin", "", false)).toBeNull();
    expect(getRouteRedirect("/signup", "", false)).toBeNull();
    expect(getRouteRedirect("/forgot-password", "", false)).toBeNull();
    expect(getRouteRedirect("/reset-password", "", false)).toBeNull();
    expect(getRouteRedirect("/auth/callback", "?code=abc", false)).toBeNull();
    expect(getRouteRedirect("/auth/confirm", "?token_hash=abc&type=signup", false)).toBeNull();
    expect(getRouteRedirect("/api/onboarding", "", false)).toBeNull();
  });

  it("redirects authenticated users with completed onboarding away from auth-only routes and prevents open redirects or loops", () => {
    expect(getRouteRedirect("/signin", "", true)).toBe("/practice");
    expect(getRouteRedirect("/signup", "", true)).toBe("/practice");
    expect(getRouteRedirect("/forgot-password", "", true)).toBe("/practice");
    expect(
      getRouteRedirect("/signin", "?next=%2Fpractice%3Fproblem%3Dma261-03-tangent-plane", true),
    ).toBe("/practice?problem=ma261-03-tangent-plane");

    // Prevent external open-redirect and auth/onboarding route redirect loops.
    expect(getRouteRedirect("/signin", "?next=https%3A%2F%2Fevil.example", true)).toBe(
      "/practice",
    );
    expect(getRouteRedirect("/signin", "?next=%2Fsignin", true)).toBe("/practice");
    expect(getRouteRedirect("/signup", "?next=%2Flogin", true)).toBe("/practice");
    expect(getRouteRedirect("/signin", "?next=%2Fonboarding", true, true)).toBe("/practice");
    expect(
      getRouteRedirect(
        "/signin",
        "?next=%2Fonboarding%3Fnext%3D%252Fpractice%253Fproblem%253Dma261-03",
        true,
        true,
      ),
    ).toBe("/practice?problem=ma261-03");
  });

  it("enforces first-time onboarding for authenticated users who have not completed it", () => {
    // Allowed to stay on /onboarding without looping.
    expect(getRouteRedirect("/onboarding", "", true, false)).toBeNull();
    expect(
      getRouteRedirect("/onboarding", "?next=%2Fpractice%3Fproblem%3Dma261-02", true, false),
    ).toBeNull();

    // Protected routes redirect to /onboarding while preserving non-default next path.
    expect(getRouteRedirect("/practice", "", true, false)).toBe("/onboarding");
    expect(
      getRouteRedirect("/practice", "?problem=ma261-02-gradient-vector", true, false),
    ).toBe("/onboarding?next=%2Fpractice%3Fproblem%3Dma261-02-gradient-vector");
    expect(getRouteRedirect("/practice/ma261", "", true, false)).toBe(
      "/onboarding?next=%2Fpractice%2Fma261",
    );

    // Auth-only routes redirect first-time users straight to /onboarding.
    expect(getRouteRedirect("/signin", "", true, false)).toBe("/onboarding");
    expect(getRouteRedirect("/signup", "", true, false)).toBe("/onboarding");
    expect(getRouteRedirect("/forgot-password", "", true, false)).toBe("/onboarding");
    expect(
      getRouteRedirect("/signin", "?next=%2Fpractice%3Fproblem%3Dma261-02", true, false),
    ).toBe("/onboarding?next=%2Fpractice%3Fproblem%3Dma261-02");
    expect(getRouteRedirect("/signin", "?next=%2Fonboarding", true, false)).toBe(
      "/onboarding",
    );
    expect(
      getRouteRedirect("/signin", "?next=https%3A%2F%2Fevil.example", true, false),
    ).toBe("/onboarding");
  });

  it("redirects completed users away from /onboarding without loops or open redirects", () => {
    expect(getRouteRedirect("/onboarding", "", true, true)).toBe("/practice");
    expect(
      getRouteRedirect("/onboarding", "?next=%2Fpractice%3Fproblem%3Dma261-03", true, true),
    ).toBe("/practice?problem=ma261-03");
    expect(getRouteRedirect("/onboarding", "?next=%2Fonboarding", true, true)).toBe(
      "/practice",
    );
    expect(getRouteRedirect("/onboarding", "?next=%2Fsignin", true, true)).toBe(
      "/practice",
    );
    expect(
      getRouteRedirect("/onboarding", "?next=https%3A%2F%2Fevil.example", true, true),
    ).toBe("/practice");
    expect(getRouteRedirect("/onboarding", "?next=%2F%2Fevil.example", true, true)).toBe(
      "/practice",
    );
  });

  it("keeps landing, practice (when onboarded), reset-password, callbacks, and API routes loop-free", () => {
    expect(getRouteRedirect("/", "", true, true)).toBeNull();
    expect(getRouteRedirect("/", "", true, false)).toBeNull();
    expect(getRouteRedirect("/practice", "", true, true)).toBeNull();
    expect(getRouteRedirect("/reset-password", "", true, true)).toBeNull();
    expect(getRouteRedirect("/reset-password", "", true, false)).toBeNull();
    expect(getRouteRedirect("/auth/callback", "?code=abc", true, false)).toBeNull();
    expect(getRouteRedirect("/auth/confirm", "?token_hash=abc&type=signup", true, false)).toBeNull();
    expect(getRouteRedirect("/api/onboarding", "", true, false)).toBeNull();
    expect(getRouteRedirect("/api/onboarding", "", true, true)).toBeNull();
  });

  it("builds and sanitizes onboarding redirect helpers cleanly", () => {
    expect(buildOnboardingRedirect("/practice")).toBe("/onboarding");
    expect(buildOnboardingRedirect("/onboarding")).toBe("/onboarding");
    expect(buildOnboardingRedirect("/signin")).toBe("/onboarding");
    expect(buildOnboardingRedirect("https://evil.example")).toBe("/onboarding");
    expect(buildOnboardingRedirect("/practice?problem=ma261-01")).toBe(
      "/onboarding?next=%2Fpractice%3Fproblem%3Dma261-01",
    );

    expect(sanitizePostAuthRedirect("/onboarding")).toBe("/practice");
    expect(sanitizePostAuthRedirect("/signin")).toBe("/practice");
    expect(sanitizePostAuthRedirect("https://evil.example")).toBe("/practice");
    expect(sanitizePostAuthRedirect("/practice?problem=ma261-05")).toBe(
      "/practice?problem=ma261-05",
    );
  });
});
