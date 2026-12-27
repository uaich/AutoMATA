"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  MIN_PASSWORD_LENGTH,
  validatePasswordReset,
  type PasswordResetField,
} from "@/lib/auth";
import { AuthSplitLayout } from "./AuthSplitLayout";
import { PasswordInput } from "./PasswordInput";

interface ResetPasswordPageProps {
  initialEmail?: string;
}

interface ResetError {
  field: PasswordResetField | null;
  message: string;
}

export function ResetPasswordPage({ initialEmail }: ResetPasswordPageProps) {
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const confirmPasswordRef = useRef<HTMLInputElement | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<ResetError | null>(null);
  const [completed, setCompleted] = useState(false);

  const trimmedEmail = initialEmail?.trim() || "";
  const passwordInvalid = error?.field === "password";
  const confirmInvalid = error?.field === "confirmPassword";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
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

    setError(null);
    setCompleted(true);
  }

  return (
    <AuthSplitLayout
      headingId="reset-password-heading"
      heading="Reset password"
      subtitle={
        trimmedEmail ? (
          <>
            Choose a new password for{" "}
            <span className="font-medium text-[#F5F1E8]">{trimmedEmail}</span>.
          </>
        ) : (
          "Choose a new password for your AutoMATA account."
        )
      }
      footer={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[#A7A093]">
          <Link
            href="/signin"
            className="font-medium text-[#E5C87B] underline decoration-[#C8A85A]/50 underline-offset-4 transition-colors hover:text-[#F5F1E8] hover:decoration-[#F5F1E8]"
          >
            Back to Sign in
          </Link>
          <span aria-hidden="true" className="text-[#232736]">
            ·
          </span>
          <Link
            href="/forgot-password"
            className="transition-colors hover:text-[#E5C87B]"
          >
            Request a new reset link
          </Link>
        </div>
      }
    >
      {completed ? (
        <div
          role="status"
          className="mt-8 space-y-5 rounded-xl border border-[#C8A85A]/45 bg-[#11131A] p-5"
        >
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[#C8A85A] uppercase">
              Password Updated
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#DDD6C9]">
              Your new password has been validated
              {trimmedEmail ? (
                <>
                  {" "}
                  for <span className="font-medium text-[#F5F1E8]">{trimmedEmail}</span>
                </>
              ) : null}
              . Cloud account persistence will activate when AutoMATA accounts launch—you can sign
              in or head directly to MA 261 practice below.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/signin"
              className="flex h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#C8A85A] bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
            >
              <span>Return to Sign in</span>
              <span aria-hidden="true">→</span>
            </Link>

            <Link
              href="/practice"
              className="flex h-[44px] w-full items-center justify-center rounded-xl border border-[#232736] bg-[#090A0E] px-4 text-sm font-medium text-[#DDD6C9] transition-colors hover:border-[#C8A85A]/60 hover:text-[#F5F1E8]"
            >
              Continue to MA 261 Practice
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
          <div className="space-y-2">
            <PasswordInput
              inputRef={passwordRef}
              id="reset-password"
              name="password"
              label="New Password"
              placeholder="New Password"
              autoComplete="new-password"
              value={password}
              invalid={passwordInvalid}
              describedBy={passwordInvalid ? "reset-error" : "reset-password-hint"}
              onChange={(nextValue) => {
                setPassword(nextValue);
                if (error) setError(null);
              }}
            />
            <p id="reset-password-hint" className="text-xs text-[#8E96AB]">
              At least {MIN_PASSWORD_LENGTH} characters.
            </p>
          </div>

          <PasswordInput
            inputRef={confirmPasswordRef}
            id="reset-confirm-password"
            name="confirmPassword"
            label="Confirm New Password"
            placeholder="Confirm New Password"
            autoComplete="new-password"
            value={confirmPassword}
            invalid={confirmInvalid}
            describedBy={confirmInvalid ? "reset-error" : undefined}
            onChange={(nextValue) => {
              setConfirmPassword(nextValue);
              if (error) setError(null);
            }}
          />

          {error && (
            <div
              id="reset-error"
              role="alert"
              className="rounded-xl border border-[#D97777]/45 bg-[#D97777]/10 px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
            >
              {error.message}
            </div>
          )}

          <button
            type="submit"
            className="h-[48px] w-full cursor-pointer rounded-xl border border-[#C8A85A] bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
          >
            Reset Password
          </button>
        </form>
      )}
    </AuthSplitLayout>
  );
}
