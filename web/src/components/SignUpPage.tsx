"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  markGuestSession,
  validateSignUpCredentials,
  type SignUpField,
} from "@/lib/auth";
import { AuthSplitLayout } from "./AuthSplitLayout";
import { PasswordInput } from "./PasswordInput";

interface SignUpError {
  field: SignUpField | null;
  message: string;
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

  const emailInvalid = error?.field === "email";
  const passwordInvalid = error?.field === "password";
  const confirmInvalid = error?.field === "confirmPassword";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateSignUpCredentials(email, password, confirmPassword);
    if (!validation.valid && validation.error) {
      setError({
        field: validation.field,
        message: validation.error,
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

    setError(null);
    markGuestSession(undefined, new Date(), email.trim());
    router.push("/practice");
  }

  return (
    <AuthSplitLayout
      headingId="signup-heading"
      heading="Sign up"
      footer={
        <p className="text-sm text-[#A7A093]">
          Already have an account?{" "}
          <Link
            href="/signin"
            className="font-medium text-[#E5C87B] underline decoration-[#C8A85A]/50 underline-offset-4 transition-colors hover:text-[#F5F1E8] hover:decoration-[#F5F1E8]"
          >
            Sign in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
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
            aria-invalid={emailInvalid || undefined}
            aria-describedby={emailInvalid ? "signup-error" : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              if (error) setError(null);
            }}
            placeholder="Email"
            className={`automata-input block h-[52px] w-full rounded-xl border bg-[#090A0E] px-4 text-[15px] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:ring-2 focus:outline-none ${
              emailInvalid
                ? "border-[#D97777] focus:border-[#D97777] focus:ring-[#D97777]/25"
                : "border-[#232736] hover:border-[#32384D] focus:border-[#C8A85A] focus:ring-[#C8A85A]/20"
            }`}
          />
        </div>

        <PasswordInput
          inputRef={passwordRef}
          id="signup-password"
          name="password"
          label="Password"
          placeholder="Password"
          autoComplete="new-password"
          value={password}
          invalid={passwordInvalid}
          describedBy={passwordInvalid ? "signup-error" : undefined}
          onChange={(nextValue) => {
            setPassword(nextValue);
            if (error) setError(null);
          }}
        />

        <PasswordInput
          inputRef={confirmPasswordRef}
          id="signup-confirm-password"
          name="confirmPassword"
          label="Confirm Password"
          placeholder="Confirm Password"
          autoComplete="new-password"
          value={confirmPassword}
          invalid={confirmInvalid}
          describedBy={confirmInvalid ? "signup-error" : undefined}
          onChange={(nextValue) => {
            setConfirmPassword(nextValue);
            if (error) setError(null);
          }}
        />

        {error && (
          <div
            id="signup-error"
            role="alert"
            className="rounded-xl border border-[#D97777]/45 bg-[#D97777]/10 px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
          >
            {error.message}
          </div>
        )}

        <button
          type="submit"
          className="mt-2 h-[48px] w-full cursor-pointer rounded-xl border border-[#C8A85A] bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
        >
          Create Guest Account
        </button>
      </form>
    </AuthSplitLayout>
  );
}
