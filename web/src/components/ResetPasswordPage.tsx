"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  formatSupabaseAuthError,
  validatePasswordReset,
  type PasswordResetField,
} from "@/lib/auth";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthSplitLayout } from "./AuthSplitLayout";
import { PasswordInput } from "./PasswordInput";
import { PasswordRequirements } from "./PasswordRequirements";

interface ResetPasswordPageProps {
  initialEmail?: string;
}

interface ResetError {
  field: PasswordResetField | null;
  message: string;
}

type RecoveryStatus = "checking" | "ready" | "missing";

export function ResetPasswordPage({ initialEmail }: ResetPasswordPageProps) {
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const confirmPasswordRef = useRef<HTMLInputElement | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<ResetError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [recoveryStatus, setRecoveryStatus] = useState<RecoveryStatus>("checking");
  const [sessionEmail, setSessionEmail] = useState<string>(initialEmail?.trim() || "");

  useEffect(() => {
    const supabase = getBrowserSupabaseClient();
    if (!supabase) {
      setRecoveryStatus("missing");
      return;
    }

    let active = true;

    void supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        if (data.user) {
          if (data.user.email) setSessionEmail(data.user.email);
          setRecoveryStatus("ready");
        } else {
          setRecoveryStatus("missing");
        }
      })
      .catch(() => {
        if (!active) return;
        setRecoveryStatus("missing");
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === "PASSWORD_RECOVERY" || session?.user) {
        if (session?.user?.email) setSessionEmail(session.user.email);
        setRecoveryStatus("ready");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const passwordInvalid = error?.field === "password";
  const hasConfirmInput = confirmPassword.length > 0;
  const passwordsMatch = hasConfirmInput && password === confirmPassword;
  const confirmMismatchLive = hasConfirmInput && password !== confirmPassword;
  const confirmInvalid = error?.field === "confirmPassword" || confirmMismatchLive;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validation = validatePasswordReset(password, confirmPassword);
    if (!validation.valid && validation.error) {
      setError({
        field: validation.field,
        message: validation.error,
      });
      if (validation.field === "password") {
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
    setSubmitting(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError({
          field: null,
          message: formatSupabaseAuthError(updateError.message),
        });
        setSubmitting(false);
        return;
      }

      setCompleted(true);
      setSubmitting(false);
    } catch {
      setError({
        field: null,
        message: "Could not reach the authentication service. Please try again.",
      });
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout
      headingId="reset-password-heading"
      heading="Reset password"
      imageSrc="/images/libraryhall.jpg"
      imageAlt="Gothic collegiate reading hall with vaulted timber ceilings, stained glass windows, hanging bronze chandeliers, and wooden study tables"
      subtitle={
        sessionEmail ? (
          <>
            Choose a new password for{" "}
            <span className="font-medium text-[#F5F1E8]">{sessionEmail}</span>.
          </>
        ) : (
          "Choose a new password for your AutoMATA guest account."
        )
      }
      footer={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#9DA3B2]">
          <Link
            href="/signin"
            className="inline-flex min-h-[44px] items-center font-medium text-[#E5E7EB] underline decoration-[#9CA3AF]/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
          >
            Back to Sign in
          </Link>
          <span aria-hidden="true" className="text-[#3A3F52]">
            ·
          </span>
          <Link
            href="/forgot-password"
            className="inline-flex min-h-[44px] items-center transition-colors hover:text-white"
          >
            Request a new reset link
          </Link>
        </div>
      }
    >
      {completed ? (
        <div role="status" className="mt-8 space-y-5 rounded-xl bg-[#14171F] p-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#BFC5D0] uppercase">
              Password Updated
            </p>
            <p className="mt-2 text-sm leading-[1.68] text-[#D1D5DB]">
              Your password has been updated
              {sessionEmail ? (
                <>
                  {" "}
                  for <span className="font-medium text-[#F5F1E8]">{sessionEmail}</span>
                </>
              ) : null}
              —continue into MA 261 practice or return to Sign in below.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/practice"
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
            >
              <span>Continue to MA 261 Practice</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="/signin"
              className="flex h-[44px] w-full items-center justify-center rounded-xl border-0 bg-[#BFC4CE] px-4 text-sm font-medium text-[#090A0E] transition-colors hover:bg-[#A6ACB8] active:bg-[#959CA9]"
            >
              Return to Sign in
            </Link>
          </div>
        </div>
      ) : recoveryStatus === "checking" ? (
        <div role="status" className="mt-8 rounded-xl bg-[#14171F] px-5 py-4 text-sm text-[#A1A6B3]">
          Verifying reset link...
        </div>
      ) : recoveryStatus === "missing" ? (
        <div role="status" className="mt-8 space-y-5 rounded-xl bg-[#14171F] p-5">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#BFC5D0] uppercase">
              Reset Link Required
            </p>
            <p className="mt-2 text-sm leading-[1.68] text-[#D1D5DB]">
              Open the password reset link sent to your email to choose a new password, or request
              a fresh reset link below.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/forgot-password"
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
            >
              <span>Request a Reset Link</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="/signin"
              className="flex h-[44px] w-full items-center justify-center rounded-xl border-0 bg-[#BFC4CE] px-4 text-sm font-medium text-[#090A0E] transition-colors hover:bg-[#A6ACB8] active:bg-[#959CA9]"
            >
              Return to Sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
          <div>
            <PasswordInput
              inputRef={passwordRef}
              id="reset-password"
              name="password"
              label="New Password"
              placeholder="New Password"
              autoComplete="new-password"
              value={password}
              invalid={passwordInvalid}
              describedBy={
                passwordInvalid
                  ? "reset-password-requirements reset-error"
                  : "reset-password-requirements"
              }
              onChange={(nextValue) => {
                setPassword(nextValue);
                if (error) setError(null);
              }}
            />
            <PasswordRequirements
              id="reset-password-requirements"
              password={password}
              showMissingAsError={passwordInvalid}
            />
          </div>

          <div>
            <PasswordInput
              inputRef={confirmPasswordRef}
              id="reset-confirm-password"
              name="confirmPassword"
              label="Confirm New Password"
              placeholder="Confirm New Password"
              autoComplete="new-password"
              value={confirmPassword}
              invalid={confirmInvalid}
              describedBy={
                hasConfirmInput
                  ? "reset-confirm-status"
                  : error?.field === "confirmPassword"
                    ? "reset-error"
                    : undefined
              }
              onChange={(nextValue) => {
                setConfirmPassword(nextValue);
                if (error) setError(null);
              }}
            />

            {hasConfirmInput && (
              <p
                id="reset-confirm-status"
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

          {error && (
            <div
              id="reset-error"
              role="alert"
              className="rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
            >
              {error.message}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-[48px] w-full cursor-pointer rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Updating Password..." : "Reset Password"}
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
