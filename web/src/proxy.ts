import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  getRouteRedirect,
  isAuthOnlyRoute,
  isProtectedRoute,
} from "@/lib/route-protection";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const config = getSupabasePublicConfig();

  if (!config) {
    const redirectTarget = getRouteRedirect(pathname, search, false);
    if (redirectTarget) {
      return NextResponse.redirect(new URL(redirectTarget, request.url));
    }
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Always validate the session with Supabase Auth (fail-closed if unavailable).
  let userId: string | null = null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  } catch {
    userId = null;
  }

  const isAuthenticated = Boolean(userId);
  let onboardingCompleted = true;
  if (userId && (isProtectedRoute(pathname) || isAuthOnlyRoute(pathname))) {
    onboardingCompleted = await getUserOnboardingCompleted(supabase, userId);
  }

  const redirectTarget = getRouteRedirect(
    pathname,
    search,
    isAuthenticated,
    onboardingCompleted,
  );
  if (redirectTarget) {
    const redirectResponse = NextResponse.redirect(new URL(redirectTarget, request.url));
    for (const cookie of supabaseResponse.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
