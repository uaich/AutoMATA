import { sanitizeRedirectPath } from "./auth";

export const PROTECTED_ROUTE_PREFIXES = ["/practice"] as const;

export const AUTH_ONLY_ROUTES = [
  "/signin",
  "/login",
  "/signup",
  "/register",
  "/forgot-password",
] as const;

function matchesPrefix(pathname: string, prefix: string): boolean {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isAuthOnlyRoute(pathname: string): boolean {
  return AUTH_ONLY_ROUTES.some((route) => matchesPrefix(pathname, route));
}

export function getRouteRedirect(
  pathname: string,
  search: string,
  isAuthenticated: boolean,
): string | null {
  if (!isAuthenticated && isProtectedRoute(pathname)) {
    const requested = sanitizeRedirectPath(`${pathname}${search}`, "/practice");
    const params = new URLSearchParams({ next: requested });
    return `/signin?${params.toString()}`;
  }

  if (isAuthenticated && isAuthOnlyRoute(pathname)) {
    const params = new URLSearchParams(search);
    const candidate = sanitizeRedirectPath(params.get("next"), "/practice");
    const candidatePath = candidate.split("?")[0] ?? "/practice";
    return isAuthOnlyRoute(candidatePath) ? "/practice" : candidate;
  }

  return null;
}
