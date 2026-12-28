import { NextResponse, type NextRequest } from "next/server";
import { sanitizeRedirectPath } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const flow = searchParams.get("flow");
  const authError = searchParams.get("error");
  const rawNext = searchParams.get("next");
  const next = sanitizeRedirectPath(rawNext, "/practice");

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
    if (rawNext && next !== "/practice") {
      signInUrl.searchParams.set("next", next);
    }
    return NextResponse.redirect(signInUrl);
  }

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(new URL(next, origin));
      }
    }
  }

  const failureUrl = new URL("/signin", origin);
  failureUrl.searchParams.set("error", "auth_callback_failed");
  return NextResponse.redirect(failureUrl);
}
