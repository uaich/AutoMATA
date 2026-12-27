"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { validateSignInCredentials } from "@/lib/auth";
import { AuthSplitLayout } from "./AuthSplitLayout";
import { PasswordInput } from "./PasswordInput";

type FeedbackSource = "school" | "google" | "credentials";

interface SignInFeedback {
  kind: "info" | "error";
  source: FeedbackSource;
  field?: "email" | "password" | null;
  message: string;
}

function SchoolIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0 text-[#DFC278]"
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
  const emailRef = useRef<HTMLInputElement | null>(null);
  const passwordRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [feedback, setFeedback] = useState<SignInFeedback | null>(null);

  const emailInvalid = feedback?.kind === "error" && feedback.field === "email";
  const passwordInvalid = feedback?.kind === "error" && feedback.field === "password";

  function handleSsoClick(provider: "school" | "google") {
    if (provider === "school") {
      setFeedback({
        kind: "info",
        source: "school",
        message:
          "Purdue & school SSO is coming soon. You can start practicing MA 261 right now with a guest account below.",
      });
      return;
    }

    setFeedback({
      kind: "info",
      source: "google",
      message:
        "Google sign-in is coming soon. Continue with a guest account below—your MA 261 solved progress is saved in this browser.",
    });
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const validation = validateSignInCredentials(email, password);
    if (!validation.valid && validation.error) {
      setFeedback({
        kind: "error",
        source: "credentials",
        field: validation.field,
        message: validation.error,
      });
      if (validation.field === "email") {
        emailRef.current?.focus();
      } else if (validation.field === "password") {
        passwordRef.current?.focus();
      }
      return;
    }

    setFeedback({
      kind: "info",
      source: "credentials",
      message:
        "Cloud account sync is still in development. Select Create a guest account below to jump into Purdue MA 261 practice with local browser progress.",
    });
  }

  return (
    <AuthSplitLayout
      headingId="signin-heading"
      heading="Sign in"
      footer={
        <p className="text-sm text-[#A7A093]">
          New Here?{" "}
          <Link
            href="/signup"
            className="font-medium text-[#E5C87B] underline decoration-[#C8A85A]/50 underline-offset-4 transition-colors hover:text-[#F5F1E8] hover:decoration-[#F5F1E8]"
          >
            Create a guest account
          </Link>
        </p>
      }
    >
      {/* Stacked left-aligned SSO buttons mirroring assets/designs/signin.png */}
      <div className="mt-7 flex flex-col items-start gap-3.5">
        <button
          type="button"
          onClick={() => handleSsoClick("school")}
          className="flex h-[50px] w-full cursor-pointer items-center gap-3 rounded-xl border border-[#232736] bg-[#11131A] px-4 text-[15px] font-medium text-[#F5F1E8] transition-colors hover:border-[#C8A85A]/60 hover:bg-[#161923] sm:w-[58%] sm:min-w-[220px]"
        >
          <SchoolIcon />
          <span>School...</span>
        </button>

        <button
          type="button"
          onClick={() => handleSsoClick("google")}
          className="flex h-[50px] w-full cursor-pointer items-center gap-3 rounded-xl border border-[#232736] bg-[#11131A] px-4 text-[15px] font-medium text-[#F5F1E8] transition-colors hover:border-[#C8A85A]/60 hover:bg-[#161923] sm:w-[58%] sm:min-w-[220px]"
        >
          <GoogleIcon />
          <span>Google...</span>
        </button>
      </div>

      {/* Horizontal "or" divider */}
      <div className="my-6 flex items-center gap-4" role="separator" aria-label="or">
        <span aria-hidden="true" className="h-px flex-1 bg-[#232736]" />
        <span className="font-landing text-sm text-[#A7A093]">or</span>
        <span aria-hidden="true" className="h-px flex-1 bg-[#232736]" />
      </div>

      {/* Credentials form */}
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
            aria-invalid={emailInvalid || undefined}
            aria-describedby={emailInvalid ? "signin-feedback" : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              if (feedback?.source === "credentials") setFeedback(null);
            }}
            placeholder="Email"
            className={`automata-input block h-[52px] w-full rounded-xl border bg-[#090A0E] px-4 text-[15px] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:ring-2 focus:outline-none ${
              emailInvalid
                ? "border-[#D97777] focus:border-[#D97777] focus:ring-[#D97777]/25"
                : "border-[#232736] hover:border-[#32384D] focus:border-[#C8A85A] focus:ring-[#C8A85A]/20"
            }`}
          />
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

          <div className="mt-2.5 flex justify-end">
            <Link
              href="/forgot-password"
              className="text-[13px] font-medium text-[#DDD6C9] transition-colors hover:text-[#E5C87B]"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        {feedback && (
          <div
            id="signin-feedback"
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`rounded-xl border px-4 py-3 text-[13px] leading-relaxed ${
              feedback.kind === "error"
                ? "border-[#D97777]/45 bg-[#D97777]/10 text-[#F3B4B4]"
                : "border-[#C8A85A]/40 bg-[#C8A85A]/10 text-[#E5C87B]"
            }`}
          >
            {feedback.message}
          </div>
        )}

        <button
          type="submit"
          className="mt-1 h-[48px] w-full cursor-pointer rounded-xl border border-[#C8A85A] bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
        >
          Sign in
        </button>
      </form>
    </AuthSplitLayout>
  );
}
