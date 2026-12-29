import { NextResponse, type NextRequest } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import {
  buildOnboardingRedirect,
  sanitizePostAuthRedirect,
} from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const flow = searchParams.get("flow");
  const authError = searchParams.get("error");
  const rawNext = searchParams.get("next");
  const next = sanitizeRedirectPath(rawNext, "/dashboard");

  if (authError) {
    const failureUrl = new URL("/signin", origin);
    failureUrl.searchParams.set("error", "invalid_link");
    return NextResponse.redirect(failureUrl);
  }

  if (flow === "signup" && code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        // Require users to explicitly log in with their email and password after confirming.
        await supabase.auth.signOut();
      }
    }

    const signInUrl = new URL("/signin", origin);
    signInUrl.searchParams.set("confirmed", "1");
    if (rawNext && next !== "/dashboard") {
      signInUrl.searchParams.set("next", next);
    }
    return NextResponse.redirect(signInUrl);
  }

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        if (!next.startsWith("/reset-password")) {
          const userId =
            data.user?.id ?? (await supabase.auth.getUser()).data.user?.id;
          if (userId) {
            const onboardingCompleted = await getUserOnboardingCompleted(
              supabase,
              userId,
            );
            if (!onboardingCompleted) {
              return NextResponse.redirect(
                new URL(buildOnboardingRedirect(next), origin),
              );
            }
          }
          return NextResponse.redirect(
            new URL(sanitizePostAuthRedirect(next, "/dashboard"), origin),
          );
        }
        return NextResponse.redirect(new URL(next, origin));
      }
    }
  }

  const failureUrl = new URL("/signin", origin);
  failureUrl.searchParams.set("error", "auth_callback_failed");
  return NextResponse.redirect(failureUrl);
}
