"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { validateEmailAddress } from "@/lib/auth";
import { AuthSplitLayout } from "./AuthSplitLayout";

export function ForgotPasswordPage() {
  const emailRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateEmailAddress(email);
    if (!validation.valid && validation.error) {
      setError(validation.error);
      emailRef.current?.focus();
      return;
    }

    setError(null);
    setSubmittedEmail(email.trim());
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
      subtitle="Enter the email address for your AutoMATA account to prepare a password reset link."
      footer={
        <p className="text-sm text-[#A7A093]">
          Remembered your password?{" "}
          <Link
            href="/signin"
            className="font-medium text-[#E5C87B] underline decoration-[#C8A85A]/50 underline-offset-4 transition-colors hover:text-[#F5F1E8] hover:decoration-[#F5F1E8]"
          >
            Sign in
          </Link>
        </p>
      }
    >
      {submittedEmail ? (
        <div
          role="status"
          className="mt-8 space-y-5 rounded-xl border border-[#C8A85A]/45 bg-[#11131A] p-5"
        >
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#C8A85A] uppercase">
              Reset Link Prepared
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#DDD6C9]">
              We prepared a password reset request for{" "}
              <span className="font-medium text-[#F5F1E8]">{submittedEmail}</span>.
              Email delivery will activate once AutoMATA cloud accounts launch—you can proceed
              directly to set a new password below.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href={`/reset-password?email=${encodeURIComponent(submittedEmail)}`}
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#C8A85A] bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
            >
              <span>Continue to Reset Password</span>
              <span aria-hidden="true">→</span>
            </Link>

            <button
              type="button"
              onClick={handleResetForm}
              className="flex h-[44px] w-full cursor-pointer items-center justify-center rounded-xl border border-[#232736] bg-[#090A0E] px-4 text-sm font-medium text-[#DDD6C9] transition-colors hover:border-[#C8A85A]/60 hover:text-[#F5F1E8]"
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
              aria-invalid={Boolean(error) || undefined}
              aria-describedby={error ? "forgot-error" : undefined}
              onChange={(event) => {
                setEmail(event.target.value);
                if (error) setError(null);
              }}
              placeholder="Email"
              className={`automata-input block h-[52px] w-full rounded-xl border bg-[#090A0E] px-4 text-[15px] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:ring-2 focus:outline-none ${
                error
                  ? "border-[#D97777] focus:border-[#D97777] focus:ring-[#D97777]/25"
                  : "border-[#232736] hover:border-[#32384D] focus:border-[#C8A85A] focus:ring-[#C8A85A]/20"
              }`}
            />
          </div>

          {error && (
            <div
              id="forgot-error"
              role="alert"
              className="rounded-xl border border-[#D97777]/45 bg-[#D97777]/10 px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            className="h-[48px] w-full cursor-pointer rounded-xl border border-[#C8A85A] bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
          >
            Send Reset Link
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
