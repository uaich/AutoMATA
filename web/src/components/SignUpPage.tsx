"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  EDU_SIGNUP_ERROR,
  formatSupabaseAuthError,
  isEduEmail,
  markGuestSession,
  sanitizeRedirectPath,
  validateSignUpCredentials,
  type SignUpField,
} from "@/lib/auth";
import { buildOnboardingRedirect } from "@/lib/route-protection";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthSplitLayout } from "./AuthSplitLayout";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";

interface SignUpError {
  field: SignUpField | null;
  message: string;
  isEdu?: boolean;
}

export function SignUpPage() {
  const router = useRouter();
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const confirmPasswordRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<SignUpError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [resendNotice, setResendNotice] = useState<string | null>(null);
  const [nextPath, setNextPath] = useState("/dashboard");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawNext = params.get("next");
    if (rawNext) {
      setNextPath(sanitizeRedirectPath(rawNext, "/dashboard"));
    }
  }, []);

  const eduBlockedLive = isEduEmail(email);
  const emailInvalid = error?.field === "email" || eduBlockedLive;
  const passwordInvalid = error?.field === "password";
  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && password === confirmPassword;
  const confirmMismatchLive = hasConfirmInput && password !== confirmPassword;
  const confirmInvalid = error?.field === "confirmPassword" || confirmMismatchLive;

  function buildSignUpRedirectUrl(): string {
    const confirmUrl = new URL("/auth/callback", window.location.origin);
    confirmUrl.searchParams.set("flow", "signup");
    if (nextPath !== "/dashboard") {
      confirmUrl.searchParams.set("next", nextPath);
    }
    return confirmUrl.toString();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validation = validateSignUpCredentials(email, password, confirmPassword);
    if (!validation.valid && validation.error) {
      setError({
        field: validation.field,
        message: validation.error,
        isEdu: validation.code === "edu_email",
      });
      if (validation.field === "email") {
        emailRef.current?.focus();
      } else if (validation.field === "password") {
        passwordRef.current?.focus();
      } else if (validation.field === "confirmPassword") {
        confirmPasswordRef.current?.focus();
      }
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setError({
        field: null,
        message:
          "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to continue.",
      });
      return;
    }

    setError(null);
    setResendNotice(null);
    setSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      const { data, error: authError } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          emailRedirectTo: buildSignUpRedirectUrl(),
          data: {
            account_type: "guest",
          },
        },
      });

      if (authError) {
        setError({
          field: authError.message.toLowerCase().includes(".edu") ? "email" : null,
          message: formatSupabaseAuthError(authError.message),
          isEdu: authError.message.toLowerCase().includes(".edu"),
        });
        setSubmitting(false);
        return;
      }

      // When email confirmations are enabled, Supabase returns an obfuscated user with empty
      // identities if the email is already registered.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setError({
          field: "email",
          message: "An account with this email already exists. Sign in instead.",
        });
        setSubmitting(false);
        return;
      }

      if (data.session) {
        markGuestSession(undefined, new Date(), trimmedEmail);
        router.push(buildOnboardingRedirect(nextPath));
        router.refresh();
        return;
      }

      setConfirmationEmail(trimmedEmail);
      setSubmitting(false);
    } catch {
      setError({
        field: null,
        message: "Could not reach the authentication service. Please try again.",
      });
      setSubmitting(false);
    }
  }

  async function handleResendConfirmation() {
    if (!confirmationEmail || resending) return;
    const supabase = getBrowserSupabaseClient();
    if (!supabase) return;

    setResending(true);
    setResendNotice(null);
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: confirmationEmail,
        options: {
          emailRedirectTo: buildSignUpRedirectUrl(),
        },
      });
      if (resendError) {
        setResendNotice(formatSupabaseAuthError(resendError.message));
      } else {
        setResendNotice("Confirmation email resent. Check your inbox.");
      }
    } catch {
      setResendNotice("Could not resend the confirmation email. Please try again.");
    } finally {
      setResending(false);
    }
  }

  const signInHref =
    nextPath !== "/dashboard" ? `/signin?next=${encodeURIComponent(nextPath)}` : "/signin";

  return (
    <AuthSplitLayout
      headingId="signup-heading"
      heading="Sign up"
      footer={
        <p className="text-sm text-[#9DA3B2]">
          Already have an account?{" "}
          <Link
            href={signInHref}
            className="inline-flex min-h-[44px] items-center font-medium text-[#E5E7EB] underline decoration-[#9CA3AF]/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {confirmationEmail ? (
        <div role="status" className="mt-8 space-y-5 rounded-xl bg-[#14171F] p-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#BFC5D0] uppercase">
              Confirm Your Email
            </p>
            <p className="mt-2 text-sm leading-[1.68] text-[#D1D5DB]">
              We sent a confirmation link to{" "}
              <span className="font-medium text-[#F5F1E8]">{confirmationEmail}</span>—click it to
              confirm your email, then sign in with your email and password.
            </p>
          </div>

          {resendNotice && (
            <p className="rounded-lg bg-[#1C202B] px-3.5 py-2.5 text-xs text-[#D8DBE0]">
              {resendNotice}
            </p>
          )}

          <div className="space-y-3">
            <Link
              href={signInHref}
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
            >
              <span>Go to Sign in</span>
              <span aria-hidden="true">→</span>
            </Link>

            <button
              type="button"
              disabled={resending}
              onClick={handleResendConfirmation}
              className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-[#BFC4CE] px-4 text-sm font-medium text-[#090A0E] transition-colors hover:bg-[#A6ACB8] active:bg-[#959CA9] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resending ? "Resending..." : "Resend confirmation email"}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
          <div>
            <label htmlFor="signup-email" className="sr-only">
              Email
            </label>
            <input
              ref={emailRef}
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              disabled={submitting}
              aria-invalid={emailInvalid || undefined}
              aria-describedby={
                eduBlockedLive
                  ? "signup-edu-notice"
                  : emailInvalid
                    ? "signup-error"
                    : undefined
              }
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError(null);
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
                id="signup-edu-notice"
                role="alert"
                className="mt-2.5 rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-[1.6] text-[#F3B4B4]"
              >
                <p>{EDU_SIGNUP_ERROR}</p>
                <Link
                  href="/signin"
                  className="mt-1 inline-flex min-h-[44px] items-center font-semibold text-[#F5F1E8] underline decoration-[#F3B4B4]/70 underline-offset-4 transition-colors hover:text-white"
                >
                  Sign in using your university →
                </Link>
              </div>
            )}
          </div>

          <div>
            <PasswordInput
              inputRef={passwordRef}
              id="signup-password"
              name="password"
              label="Password"
              placeholder="Password"
              autoComplete="new-password"
              value={password}
              invalid={passwordInvalid}
              describedBy={
                passwordInvalid
                  ? "signup-password-requirements signup-error"
                  : "signup-password-requirements"
              }
              onChange={(nextValue) => {
                setPassword(nextValue);
                if (error) setError(null);
              }}
            />

            <PasswordRequirements
              id="signup-password-requirements"
              password={password}
              showMissingAsError={passwordInvalid}
            />
          </div>

          <div>
            <PasswordInput
              inputRef={confirmPasswordRef}
              id="signup-confirm-password"
              name="confirmPassword"
              label="Confirm Password"
              placeholder="Confirm Password"
              autoComplete="new-password"
              value={confirmPassword}
              invalid={confirmInvalid}
              describedBy={
                hasConfirmInput
                  ? "signup-confirm-status"
                  : error?.field === "confirmPassword"
                    ? "signup-error"
                    : undefined
              }
              onChange={(nextValue) => {
                setConfirmPassword(nextValue);
                if (error) setError(null);
              }}
            />

            {hasConfirmInput && (
              <p
                id="signup-confirm-status"
                aria-live="polite"
                className={`mt-2 flex items-center gap-1.5 px-1 text-xs ${
                  passwordsMatch ? "text-emerald-300" : "text-[#F3B4B4]"
                }`}
              >
                <span aria-hidden="true" className="font-mono">
                  {passwordsMatch ? "✓" : "×"}
                </span>
                <span>{passwordsMatch ? "Passwords match" : "Passwords do not match"}</span>
              </p>
            )}
          </div>

          {error && !(eduBlockedLive && error.isEdu) && (
            <div
              id="signup-error"
              role="alert"
              className="rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
            >
              <p>{error.message}</p>
              {error.isEdu && (
                <Link
                  href="/signin"
                  className="mt-1 inline-flex min-h-[44px] items-center font-semibold text-[#F5F1E8] underline decoration-[#F3B4B4]/70 underline-offset-4 transition-colors hover:text-white"
                >
                  Sign in using your university →
                </Link>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 h-[48px] w-full cursor-pointer rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Creating Guest Account..." : "Create Guest Account"}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
