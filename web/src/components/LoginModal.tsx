"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface LoginModalProps {
  open: boolean;
  onClose: () => void;
}

export function LoginModal({ open, onClose }: LoginModalProps) {
  const emailRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    emailRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(
      "Account sign-in is coming soon. Continue as a guest below—your MA 261 solved progress is saved automatically in this browser.",
    );
  }

  return (
    <div
      className="font-landing fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/85 px-4"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-dialog-title"
        className="w-full max-w-md rounded-2xl border border-[#C8A85A] bg-[#11131A] p-6 shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.16em] text-[#C8A85A] uppercase">
              AutoMATA Archive
            </p>
            <h2
              id="login-dialog-title"
              className="mt-1 text-2xl font-semibold tracking-[0.02em] text-[#F5F1E8]"
            >
              Log in
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close login dialog"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#232736] text-[#8E96AB] transition-colors hover:border-[#C8A85A]/40 hover:text-[#F5F1E8]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
            >
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <p className="mt-2 text-sm leading-relaxed text-[#A7A093]">
          Sign in to sync your Purdue MA 261 practice sets across devices, or enter directly as a guest.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="automata-login-email"
              className="block text-xs font-medium tracking-[0.08em] text-[#CFC9BD] uppercase"
            >
              Email
            </label>
            <input
              ref={emailRef}
              id="automata-login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (notice) setNotice(null);
              }}
              placeholder="name@purdue.edu"
              className="automata-input mt-1.5 block w-full rounded-lg border border-[#232736] bg-[#090A0E] px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#636B82] transition-colors focus:border-[#C8A85A] focus:ring-2 focus:ring-[#C8A85A]/25 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="automata-login-password"
              className="block text-xs font-medium tracking-[0.08em] text-[#CFC9BD] uppercase"
            >
              Password
            </label>
            <input
              id="automata-login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (notice) setNotice(null);
              }}
              placeholder="••••••••"
              className="automata-input mt-1.5 block w-full rounded-lg border border-[#232736] bg-[#090A0E] px-3.5 py-2.5 text-sm text-[#F5F1E8] placeholder:text-[#636B82] transition-colors focus:border-[#C8A85A] focus:ring-2 focus:ring-[#C8A85A]/25 focus:outline-none"
            />
          </div>

          {notice && (
            <div
              role="status"
              className="rounded-lg border border-[#C8A85A]/35 bg-[#C8A85A]/10 px-3.5 py-2.5 text-xs leading-relaxed text-[#E5C87B]"
            >
              {notice}
            </div>
          )}

          <button
            type="submit"
            className="w-full rounded-lg border border-[#C8A85A]/60 bg-[#C8A85A] px-4 py-2.5 text-sm font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278]"
          >
            Sign in
          </button>
        </form>

        <div className="mt-4 border-t border-[#232736] pt-4">
          <Link
            href="/practice"
            onClick={onClose}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#232736] bg-[#161923] px-4 py-2.5 text-sm font-medium text-[#F5F1E8] transition-colors hover:border-[#C8A85A]/45 hover:text-[#DFC278]"
          >
            <span>Continue as Guest to MA 261 Practice</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
