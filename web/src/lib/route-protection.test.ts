import { describe, expect, it } from "vitest";
import {
  getRouteRedirect,
  isAuthOnlyRoute,
  isProtectedRoute,
} from "./route-protection";

describe("route protection policy", () => {
  it("classifies protected and auth-only routes accurately", () => {
    expect(isProtectedRoute("/practice")).toBe(true);
    expect(isProtectedRoute("/practice/ma261")).toBe(true);
    expect(isProtectedRoute("/")).toBe(false);
    expect(isProtectedRoute("/signin")).toBe(false);
    expect(isProtectedRoute("/reset-password")).toBe(false);

    expect(isAuthOnlyRoute("/signin")).toBe(true);
    expect(isAuthOnlyRoute("/login")).toBe(true);
    expect(isAuthOnlyRoute("/signup")).toBe(true);
    expect(isAuthOnlyRoute("/register")).toBe(true);
    expect(isAuthOnlyRoute("/forgot-password")).toBe(true);
    expect(isAuthOnlyRoute("/reset-password")).toBe(false);
    expect(isAuthOnlyRoute("/")).toBe(false);
    expect(isAuthOnlyRoute("/practice")).toBe(false);
  });

  it("redirects unauthenticated visitors on protected routes to /signin with preserved next path", () => {
    expect(getRouteRedirect("/practice", "", false)).toBe("/signin?next=%2Fpractice");
    expect(
      getRouteRedirect("/practice", "?problem=ma261-02-gradient-vector", false),
    ).toBe("/signin?next=%2Fpractice%3Fproblem%3Dma261-02-gradient-vector");
  });

  it("allows unauthenticated visitors on public, auth, and callback routes", () => {
    expect(getRouteRedirect("/", "", false)).toBeNull();
    expect(getRouteRedirect("/signin", "", false)).toBeNull();
    expect(getRouteRedirect("/signup", "", false)).toBeNull();
    expect(getRouteRedirect("/forgot-password", "", false)).toBeNull();
    expect(getRouteRedirect("/reset-password", "", false)).toBeNull();
    expect(getRouteRedirect("/auth/callback", "?code=abc", false)).toBeNull();
  });

  it("redirects authenticated users away from auth-only routes and prevents open redirects or loops", () => {
    expect(getRouteRedirect("/signin", "", true)).toBe("/practice");
    expect(getRouteRedirect("/signup", "", true)).toBe("/practice");
    expect(getRouteRedirect("/forgot-password", "", true)).toBe("/practice");
    expect(
      getRouteRedirect("/signin", "?next=%2Fpractice%3Fproblem%3Dma261-03-tangent-plane", true),
    ).toBe("/practice?problem=ma261-03-tangent-plane");

    // Prevent external open-redirect and auth-route redirect loops.
    expect(getRouteRedirect("/signin", "?next=https%3A%2F%2Fevil.example", true)).toBe(
      "/practice",
    );
    expect(getRouteRedirect("/signin", "?next=%2Fsignin", true)).toBe("/practice");
    expect(getRouteRedirect("/signup", "?next=%2Flogin", true)).toBe("/practice");
  });

  it("keeps landing, practice, and reset-password accessible when authenticated", () => {
    expect(getRouteRedirect("/", "", true)).toBeNull();
    expect(getRouteRedirect("/practice", "", true)).toBeNull();
    expect(getRouteRedirect("/reset-password", "", true)).toBeNull();
  });
});
