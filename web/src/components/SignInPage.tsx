"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  EDU_SIGNIN_ERROR,
  formatSupabaseAuthError,
  isEduEmail,
  markGuestSession,
  sanitizeRedirectPath,
  validateSignInCredentials,
} from "@/lib/auth";
import {
  buildOnboardingRedirect,
  sanitizePostAuthRedirect,
} from "@/lib/route-protection";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { AuthSplitLayout } from "./AuthSplitLayout";
import { PasswordInput } from "./PasswordInput";

type FeedbackSource = "school" | "google" | "credentials" | "callback";

interface SignInFeedback {
  kind: "info" | "success" | "error";
  source: FeedbackSource;
  field?: "email" | "password" | null;
  isEdu?: boolean;
  canResend?: boolean;
  message: string;
}

function SchoolIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0 text-[#090A0E]"
    >
      <path d="M3 10.5 12 5l9 5.5" />
      <path d="M4.5 10.5h15" />
      <path d="M6.5 10.5v7" />
      <path d="M10.17 10.5v7" />
      <path d="M13.83 10.5v7" />
      <path d="M17.5 10.5v7" />
      <path d="M3.5 17.5h17" />
      <path d="M2.5 20h19" />
    </svg>
  );
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.45c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.18-2.08H12Z"
      />
      <path
        fill="#34A853"
        d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.66 0-4.91-1.8-5.72-4.21l-3.4 2.63A10.18 10.18 0 0 0 12 22Z"
      />
      <path
        fill="#FBBC05"
        d="M6.28 13.75a6.12 6.12 0 0 1 0-3.5l-3.4-2.63a10.2 10.2 0 0 0 0 8.76l3.4-2.63Z"
      />
      <path
        fill="#4285F4"
        d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.74 2 12 2a10.18 10.18 0 0 0-9.12 5.62l3.4 2.63C7.09 7.84 9.34 6.04 12 6.04Z"
      />
    </svg>
  );
}

export function SignInPage() {
  const router = useRouter();
  const schoolButtonRef = useRef<HTMLButtonElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<SignInFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [oauthPending, setOauthPending] = useState<"google" | "school" | null>(null);
  const [nextPath, setNextPath] = useState("/dashboard");

  const eduBlockedLive = isEduEmail(email);
  const emailInvalid =
    (feedback?.kind === "error" && feedback.field === "email") || eduBlockedLive;
  const passwordInvalid = feedback?.kind === "error" && feedback.field === "password";

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawNext = params.get("next");
    const resolvedNext = rawNext ? sanitizeRedirectPath(rawNext, "/dashboard") : "/dashboard";
    if (rawNext) {
      setNextPath(resolvedNext);
    }

    const errorParam = params.get("error");
    const confirmedParam = params.get("confirmed");
    if (confirmedParam === "1") {
      setFeedback({
        kind: "success",
        source: "callback",
        message: "Email confirmed! Sign in with your email and password to continue.",
      });
    } else if (errorParam === "auth_callback_failed" || errorParam === "invalid_link") {
      setFeedback({
        kind: "error",
        source: "callback",
        message: "Your sign-in link expired or could not be verified. Please try again.",
      });
    } else if (rawNext) {
      setFeedback({
        kind: "info",
        source: "callback",
        message: resolvedNext.startsWith("/practice")
          ? "Sign in or create a guest account to access MA 261 practice."
          : "Sign in or create a guest account to open your AutoMATA dashboard.",
      });
    }
  }, []);

  async function handleSchoolClick() {
    if (submitting || oauthPending) return;
    setOauthPending("school");

    const trimmedDomain = isEduEmail(email)
      ? email.trim().toLowerCase().split("@")[1]
      : "purdue.edu";

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setFeedback({
        kind: "info",
        source: "school",
        message:
          "University (.edu) sign-in uses institutional SAML/OIDC SSO. Configure Supabase and your university identity provider to enable it.",
      });
      setOauthPending(null);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signInWithSSO({
        domain: trimmedDomain,
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      if (error || !data?.url) {
        setFeedback({
          kind: "info",
          source: "school",
          message: `University SSO for ${trimmedDomain} is not registered in this Supabase instance yet. Register your university SAML/OIDC provider in Supabase Auth to enable .edu sign-in.`,
        });
        setOauthPending(null);
        return;
      }

      window.location.assign(data.url);
    } catch {
      setFeedback({
        kind: "info",
        source: "school",
        message:
          "University SSO is not configured in this Supabase instance yet. Register your university SAML/OIDC provider in Supabase Auth to enable .edu sign-in.",
      });
      setOauthPending(null);
    }
  }

  async function handleGoogleClick() {
    if (submitting || oauthPending) return;
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setFeedback({
        kind: "error",
        source: "google",
        message:
          "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to continue.",
      });
      return;
    }

    setOauthPending("google");
    setFeedback(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      if (error) {
        setFeedback({
          kind: "info",
          source: "google",
          message:
            "Google sign-in is not enabled in this Supabase instance yet. Enable the Google OAuth provider in Supabase or sign in with a non-.edu guest account below.",
        });
        setOauthPending(null);
      }
    } catch {
      setFeedback({
        kind: "error",
        source: "google",
        message: "Could not start Google sign-in. Please try again.",
      });
      setOauthPending(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || oauthPending) return;

    const validation = validateSignInCredentials(email, password);
    if (!validation.valid && validation.error) {
      setFeedback({
        kind: "error",
        source: "credentials",
        field: validation.field,
        isEdu: validation.code === "edu_email",
        message: validation.error,
      });
      if (validation.code === "edu_email") {
        schoolButtonRef.current?.focus();
      } else if (validation.field === "email") {
        emailRef.current?.focus();
      } else if (validation.field === "password") {
        passwordRef.current?.focus();
      }
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setFeedback({
        kind: "error",
        source: "credentials",
        message:
          "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to continue.",
      });
      return;
    }

    setFeedback(null);
    setSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (error) {
        const unconfirmed = error.message.toLowerCase().includes("email not confirmed");
        setFeedback({
          kind: "error",
          source: "credentials",
          canResend: unconfirmed,
          message: formatSupabaseAuthError(error.message),
        });
        setSubmitting(false);
        return;
      }

      markGuestSession(undefined, new Date(), trimmedEmail);

      const userId = data.user?.id;
      const postAuthTarget = sanitizePostAuthRedirect(nextPath, "/dashboard");
      const onboardingCompleted = userId
        ? await getUserOnboardingCompleted(supabase, userId)
        : true;
      const destination = onboardingCompleted
        ? postAuthTarget
        : buildOnboardingRedirect(postAuthTarget);

      router.push(destination);
      router.refresh();
    } catch {
      setFeedback({
        kind: "error",
        source: "credentials",
        message: "Could not reach the authentication service. Please try again.",
      });
      setSubmitting(false);
    }
  }

  async function handleResendConfirmation() {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || isEduEmail(trimmedEmail) || resending) return;
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    setResending(true);
    try {
      const confirmUrl = new URL("/auth/callback", window.location.origin);
      confirmUrl.searchParams.set("flow", "signup");
      if (nextPath !== "/dashboard") {
        confirmUrl.searchParams.set("next", nextPath);
      }
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: trimmedEmail,
        options: {
          emailRedirectTo: confirmUrl.toString(),
        },
      });
      if (error) {
        setFeedback({
          kind: "error",
          source: "credentials",
          message: formatSupabaseAuthError(error.message),
        });
      } else {
        setFeedback({
          kind: "success",
          source: "credentials",
          message: `Confirmation email resent to ${trimmedEmail}. Check your inbox, then sign in.`,
        });
      }
    } catch {
      setFeedback({
        kind: "error",
        source: "credentials",
        message: "Could not resend the confirmation email. Please try again.",
      });
    } finally {
      setResending(false);
    }
  }

  return (
    <AuthSplitLayout
      headingId="signin-heading"
      heading="Sign in"
      footer={
        <p className="text-sm text-[#9DA3B2]">
          New Here?{" "}
          <Link
            href={nextPath !== "/dashboard" ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"}
            className="inline-flex min-h-[44px] items-center font-medium text-[#E5E7EB] underline decoration-[#9CA3AF]/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
          >
            Create a guest account
          </Link>
        </p>
      }
    >
      {/* Stacked left-aligned SSO buttons mirroring assets/designs/signin.png */}
      <div className="mt-7 flex flex-col items-start gap-3.5">
        <button
          ref={schoolButtonRef}
          type="button"
          disabled={submitting || oauthPending !== null}
          onClick={handleSchoolClick}
          className="flex h-[50px] w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-[#D8DBE0] px-4 text-[15px] font-medium text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60 sm:w-[58%] sm:min-w-[220px]"
        >
          <SchoolIcon />
          <span>{oauthPending === "school" ? "Connecting..." : "School..."}</span>
        </button>

        <button
          type="button"
          disabled={submitting || oauthPending !== null}
          onClick={handleGoogleClick}
          className="flex h-[50px] w-full cursor-pointer items-center gap-3 rounded-xl border-0 bg-[#D8DBE0] px-4 text-[15px] font-medium text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60 sm:w-[58%] sm:min-w-[220px]"
        >
          <GoogleIcon />
          <span>{oauthPending === "google" ? "Redirecting..." : "Google..."}</span>
        </button>
      </div>

      {/* Horizontal "or" divider */}
      <div className="my-6 flex items-center gap-4" role="separator" aria-label="or">
        <span aria-hidden="true" className="h-px flex-1 bg-[#232736]" />
        <span className="font-landing text-sm text-[#9DA3B2]">or</span>
        <span aria-hidden="true" className="h-px flex-1 bg-[#232736]" />
      </div>

      {/* Guest email & password credentials form */}
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="signin-email" className="sr-only">
            Email
          </label>
          <input
            ref={emailRef}
            id="signin-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            disabled={submitting}
            aria-invalid={emailInvalid || undefined}
            aria-describedby={
              eduBlockedLive
                ? "signin-edu-notice"
                : emailInvalid
                  ? "signin-feedback"
                  : undefined
            }
            onChange={(event) => {
              setEmail(event.target.value);
              if (feedback?.source === "credentials") setFeedback(null);
            }}
            placeholder="Email"
            className={`automata-input block h-[52px] w-full rounded-xl border-0 px-4 text-[15px] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:outline-none disabled:opacity-60 ${
              emailInvalid
                ? "bg-[#2B171A] focus:bg-[#341C20]"
                : "bg-[#171A22] hover:bg-[#1D202A] focus:bg-[#232734]"
            }`}
          />

          {eduBlockedLive && (
            <div
              id="signin-edu-notice"
              role="alert"
              className="mt-2.5 rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-[1.6] text-[#F3B4B4]"
            >
              <p>{EDU_SIGNIN_ERROR}</p>
              <button
                type="button"
                onClick={handleSchoolClick}
                className="mt-1 inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-[#F5F1E8] underline decoration-[#F3B4B4]/70 underline-offset-4 transition-colors hover:text-white"
              >
                Use School... university sign-in ↑
              </button>
            </div>
          )}
        </div>

        <div>
          <PasswordInput
            inputRef={passwordRef}
            id="signin-password"
            name="password"
            label="Password"
            placeholder="Password"
            autoComplete="current-password"
            value={password}
            invalid={passwordInvalid}
            describedBy={passwordInvalid ? "signin-feedback" : undefined}
            onChange={(nextValue) => {
              setPassword(nextValue);
              if (feedback?.source === "credentials") setFeedback(null);
            }}
          />

          <div className="mt-1 flex justify-end">
            <Link
              href="/forgot-password"
              className="inline-flex min-h-[44px] items-center text-[13px] font-medium text-[#D1D5DB] transition-colors hover:text-white"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        {feedback && !(eduBlockedLive && feedback.isEdu) && (
          <div
            id="signin-feedback"
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`rounded-xl px-4 py-3 text-[13px] leading-relaxed ${
              feedback.kind === "error"
                ? "bg-[#2B171A] text-[#F3B4B4]"
                : feedback.kind === "success"
                  ? "bg-[#12261E] text-emerald-300"
                  : "bg-[#181B24] text-[#D8DBE0]"
            }`}
          >
            <p>{feedback.message}</p>
            {feedback.canResend && (
              <button
                type="button"
                disabled={resending}
                onClick={handleResendConfirmation}
                className="mt-1 inline-flex min-h-[44px] cursor-pointer items-center font-semibold text-[#F5F1E8] underline decoration-[#F3B4B4]/70 underline-offset-4 transition-colors hover:text-white disabled:opacity-60"
              >
                {resending ? "Resending confirmation..." : "Resend confirmation email"}
              </button>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || oauthPending !== null}
          className="mt-1 h-[48px] w-full cursor-pointer rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? "Signing in..." : "Sign in"}
        </button>
      </form>
    </AuthSplitLayout>
  );
}
