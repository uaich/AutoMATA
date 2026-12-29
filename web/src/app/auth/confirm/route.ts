import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import {
  buildOnboardingRedirect,
  sanitizePostAuthRedirect,
} from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const rawNext = searchParams.get("next");
  const type =
    rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;
  const fallbackNext = type === "recovery" ? "/reset-password" : "/dashboard";
  const next = sanitizeRedirectPath(rawNext, fallbackNext);

  if (tokenHash && type) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { data, error } = await supabase.auth.verifyOtp({
        type,
        token_hash: tokenHash,
      });
      if (!error) {
        if (type === "signup") {
          // Require explicit email + password sign-in after confirming email.
          await supabase.auth.signOut();
          const signInUrl = new URL("/signin", origin);
          signInUrl.searchParams.set("confirmed", "1");
          if (rawNext && next !== "/dashboard") {
            signInUrl.searchParams.set("next", next);
          }
          return NextResponse.redirect(signInUrl);
        }
        if (type !== "recovery" && !next.startsWith("/reset-password")) {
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

  const failureUrl = new URL(
    type === "recovery" ? "/forgot-password" : "/signin",
    origin,
  );
  failureUrl.searchParams.set("error", "invalid_link");
  return NextResponse.redirect(failureUrl);
}
