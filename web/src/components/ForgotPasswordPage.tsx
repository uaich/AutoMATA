"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  EDU_FORGOT_ERROR,
  formatSupabaseAuthError,
  isEduEmail,
  validateForgotPasswordEmail,
} from "@/lib/auth";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthSplitLayout } from "./AuthSplitLayout";

export function ForgotPasswordPage() {
  const emailRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const eduBlockedLive = isEduEmail(email);
  const emailInvalid = Boolean(error) || eduBlockedLive;

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("error") === "invalid_link") {
      setError("Your password reset link expired or is invalid. Request a new link below.");
    }
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validation = validateForgotPasswordEmail(email);
    if (!validation.valid && validation.error) {
      setError(validation.error);
      emailRef.current?.focus();
      return;
    }

    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setError(
        "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to continue.",
      );
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const trimmedEmail = email.trim();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (resetError) {
        setError(formatSupabaseAuthError(resetError.message));
        setSubmitting(false);
        return;
      }

      setSubmittedEmail(trimmedEmail);
      setSubmitting(false);
    } catch {
      setError("Could not reach the authentication service. Please try again.");
      setSubmitting(false);
    }
  }

  function handleResetForm() {
    setSubmittedEmail(null);
    setError(null);
    queueMicrotask(() => emailRef.current?.focus());
  }

  return (
    <AuthSplitLayout
      headingId="forgot-password-heading"
      heading="Forgot password"
      subtitle="Enter your guest account email address to receive a password reset link."
      imageSrc="/images/libraryhall.jpg"
      imageAlt="Gothic collegiate reading hall with vaulted timber ceilings, stained glass windows, hanging bronze chandeliers, and wooden study tables"
      footer={
        <p className="text-sm text-[#9DA3B2]">
          Remembered your password?{" "}
          <Link
            href="/signin"
            className="inline-flex min-h-[44px] items-center font-medium text-[#E5E7EB] underline decoration-[#9CA3AF]/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {submittedEmail ? (
        <div role="status" className="mt-8 space-y-5 rounded-xl bg-[#14171F] p-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#BFC5D0] uppercase">
              Reset Link Sent
            </p>
            <p className="mt-2 text-sm leading-[1.68] text-[#D1D5DB]">
              If an account exists for{" "}
              <span className="font-medium text-[#F5F1E8]">{submittedEmail}</span>, a password
              reset link has been sent to that inbox.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/signin"
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
            >
              <span>Return to Sign in</span>
              <span aria-hidden="true">→</span>
            </Link>

            <button
              type="button"
              onClick={handleResetForm}
              className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-[#BFC4CE] px-4 text-sm font-medium text-[#090A0E] transition-colors hover:bg-[#A6ACB8] active:bg-[#959CA9]"
            >
              Use a different email
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <div>
            <label htmlFor="forgot-email" className="sr-only">
              Email
            </label>
            <input
              ref={emailRef}
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              disabled={submitting}
              aria-invalid={emailInvalid || undefined}
              aria-describedby={
                eduBlockedLive
                  ? "forgot-edu-notice"
                  : error
                    ? "forgot-error"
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
                id="forgot-edu-notice"
                role="alert"
                className="mt-2.5 rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-[1.6] text-[#F3B4B4]"
              >
                <p>{EDU_FORGOT_ERROR}</p>
                <Link
                  href="/signin"
                  className="mt-1 inline-flex min-h-[44px] items-center font-semibold text-[#F5F1E8] underline decoration-[#F3B4B4]/70 underline-offset-4 transition-colors hover:text-white"
                >
                  Sign in using your university →
                </Link>
              </div>
            )}
          </div>

          {error && !eduBlockedLive && (
            <div
              id="forgot-error"
              role="alert"
              className="rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-[48px] w-full cursor-pointer rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Sending Reset Link..." : "Send Reset Link"}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
