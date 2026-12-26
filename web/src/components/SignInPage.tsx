"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { markGuestSession, validateSignInCredentials } from "@/lib/auth";

type FeedbackSource = "school" | "google" | "forgot" | "credentials";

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
  const [showPassword, setShowPassword] = useState(false);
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

  function handleForgotPassword() {
    if (feedback?.source === "forgot") {
      setFeedback(null);
      return;
    }
    setFeedback({
      kind: "info",
      source: "forgot",
      message:
        "Password recovery will open once AutoMATA accounts launch. No account is needed today—use Create a guest account below to enter the practice archive.",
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
    <main className="min-h-svh w-full bg-[#090A0E] text-[#F5F1E8]">
      <div className="mx-auto grid min-h-svh w-full max-w-[1600px] grid-cols-1 gap-8 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[minmax(360px,43%)_1fr] lg:gap-12 lg:px-10 lg:py-9 xl:gap-14 xl:px-12 xl:py-11">
        {/* Left sign-in column matching assets/designs/signin.png */}
        <section
          aria-labelledby="signin-heading"
          className="flex min-w-0 flex-col justify-between lg:py-1"
        >
          <div className="w-full max-w-[460px]">
            <Link
              href="/"
              className="font-landing group inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-[#A7A093] uppercase transition-colors hover:text-[#E5C87B]"
            >
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:-translate-x-0.5"
              >
                ←
              </span>
              <span>AUTOMATA</span>
            </Link>

            <h1
              id="signin-heading"
              className="font-landing mt-6 text-[2rem] leading-tight font-semibold tracking-[-0.01em] text-[#F5F1E8] sm:text-[2.25rem]"
            >
              Sign in
            </h1>

            {/* Stacked left-aligned SSO buttons mirroring the wireframe proportion */}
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
                <label htmlFor="signin-password" className="sr-only">
                  Password
                </label>
                <div className="relative">
                  <input
                    ref={passwordRef}
                    id="signin-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    aria-invalid={passwordInvalid || undefined}
                    aria-describedby={passwordInvalid ? "signin-feedback" : undefined}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      if (feedback?.source === "credentials") setFeedback(null);
                    }}
                    placeholder="Password"
                    className={`automata-input block h-[52px] w-full rounded-xl border bg-[#090A0E] pr-12 pl-4 text-[15px] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:ring-2 focus:outline-none ${
                      passwordInvalid
                        ? "border-[#D97777] focus:border-[#D97777] focus:ring-[#D97777]/25"
                        : "border-[#232736] hover:border-[#32384D] focus:border-[#C8A85A] focus:ring-[#C8A85A]/20"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                    className="absolute top-1/2 right-3 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-[#8E96AB] transition-colors hover:text-[#DFC278]"
                  >
                    {showPassword ? (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                      >
                        <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c6.5 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                        <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3.5 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                        <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                        <path d="M2 2l20 20" />
                      </svg>
                    ) : (
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-4 w-4"
                      >
                        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>

                <div className="mt-2.5 flex justify-end">
                  <button
                    type="button"
                    aria-expanded={feedback?.source === "forgot"}
                    onClick={handleForgotPassword}
                    className="cursor-pointer text-[13px] font-medium text-[#DDD6C9] transition-colors hover:text-[#E5C87B]"
                  >
                    Forgot password?
                  </button>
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
                className="mt-1 h-[48px] w-full cursor-pointer rounded-xl border border-[#C8A85A]/70 bg-[#C8A85A] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
              >
                Sign in
              </button>
            </form>
          </div>

          {/* Bottom guest-account prompt matching assets/designs/signin.png */}
          <p className="mt-8 pt-4 text-sm text-[#A7A093] lg:mt-10">
            New Here?{" "}
            <Link
              href="/practice"
              onClick={() => markGuestSession()}
              className="font-medium text-[#E5C87B] underline decoration-[#C8A85A]/50 underline-offset-4 transition-colors hover:text-[#F5F1E8] hover:decoration-[#F5F1E8]"
            >
              Create a guest account
            </Link>
          </p>
        </section>

        {/* Right framed architectural image panel matching assets/designs/signin.png */}
        <aside
          aria-label="AutoMATA library hall"
          className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#C8A85A]/45 bg-[#11131A] shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:aspect-[16/9] lg:aspect-auto lg:min-h-full lg:rounded-3xl"
        >
          <Image
            src="/images/libraryllobby.jpg"
            alt="Grand classical library hall with vaulted ceilings, warm brass study lamps, mezzanine galleries, and wooden bookcases"
            fill
            priority
            unoptimized
            sizes="(min-width: 1024px) 57vw, 100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-t from-[#090A0E]/20 via-transparent to-[#090A0E]/10 ring-1 ring-inset ring-[#F5F1E8]/10"
          />
        </aside>
      </div>
    </main>
  );
}
