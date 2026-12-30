import { sanitizeRedirectPath } from "./auth";

export const HOME_ROUTE = "/dashboard";
export const ONBOARDING_ROUTE = "/onboarding";

export const PROTECTED_ROUTE_PREFIXES = [
  HOME_ROUTE,
  "/practice",
  "/courses",
  "/create-course",
  "/creator",
  ONBOARDING_ROUTE,
] as const;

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

function stripQueryAndHash(path: string): string {
  return path.split(/[?#]/)[0] ?? "";
}

export function isOnboardingRoute(pathname: string): boolean {
  return matchesPrefix(pathname, ONBOARDING_ROUTE);
}

export function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_ROUTE_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix));
}

export function isAuthOnlyRoute(pathname: string): boolean {
  return AUTH_ONLY_ROUTES.some((route) => matchesPrefix(pathname, route));
}

export function sanitizePostAuthRedirect(
  rawNext: string | null | undefined,
  fallback = HOME_ROUTE,
): string {
  const candidate = sanitizeRedirectPath(rawNext, fallback);
  const candidatePath = stripQueryAndHash(candidate);

  if (isOnboardingRoute(candidatePath)) {
    const queryIndex = candidate.indexOf("?");
    if (queryIndex !== -1) {
      const innerParams = new URLSearchParams(candidate.slice(queryIndex));
      const innerNext = innerParams.get("next");
      if (innerNext) {
        const innerCandidate = sanitizeRedirectPath(innerNext, fallback);
        const innerPath = stripQueryAndHash(innerCandidate);
        if (
          innerCandidate &&
          !isAuthOnlyRoute(innerPath) &&
          !isOnboardingRoute(innerPath)
        ) {
          return innerCandidate;
        }
      }
    }
    return fallback;
  }

  if (isAuthOnlyRoute(candidatePath)) {
    return fallback;
  }

  return candidate;
}

export function buildOnboardingRedirect(nextPath?: string | null): string {
  const target = sanitizePostAuthRedirect(nextPath, HOME_ROUTE);
  if (target === HOME_ROUTE) {
    return ONBOARDING_ROUTE;
  }
  const params = new URLSearchParams({ next: target });
  return `${ONBOARDING_ROUTE}?${params.toString()}`;
}

export function getRouteRedirect(
  pathname: string,
  search: string,
  isAuthenticated: boolean,
  onboardingCompleted = true,
): string | null {
  if (!isAuthenticated) {
    if (!isProtectedRoute(pathname)) {
      return null;
    }

    if (isOnboardingRoute(pathname)) {
      const params = new URLSearchParams(search);
      const rawNext = params.get("next");
      const validNext = rawNext ? sanitizePostAuthRedirect(rawNext, "") : "";
      const requested =
        validNext && validNext !== HOME_ROUTE ? validNext : ONBOARDING_ROUTE;
      const signInParams = new URLSearchParams({ next: requested });
      return `/signin?${signInParams.toString()}`;
    }

    const requested = sanitizeRedirectPath(`${pathname}${search}`, HOME_ROUTE);
    const params = new URLSearchParams({ next: requested });
    return `/signin?${params.toString()}`;
  }

  if (isOnboardingRoute(pathname)) {
    if (!onboardingCompleted) {
      return null;
    }
    const params = new URLSearchParams(search);
    return sanitizePostAuthRedirect(params.get("next"), HOME_ROUTE);
  }

  if (isProtectedRoute(pathname)) {
    if (!onboardingCompleted) {
      return buildOnboardingRedirect(`${pathname}${search}`);
    }
    return null;
  }

  if (isAuthOnlyRoute(pathname)) {
    const params = new URLSearchParams(search);
    const target = sanitizePostAuthRedirect(params.get("next"), HOME_ROUTE);
    if (!onboardingCompleted) {
      return buildOnboardingRedirect(target);
    }
    return target;
  }

  return null;
}
