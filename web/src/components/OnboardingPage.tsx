"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { clearGuestSession } from "@/lib/auth";
import {
  getFirstName,
  ONBOARDING_QUESTIONS,
  validateOnboardingAnswer,
  validateOnboardingAnswers,
  type OnboardingAnswers,
  type OnboardingField,
} from "@/lib/onboarding";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { AuthSplitLayout } from "./AuthSplitLayout";

interface OnboardingPageProps {
  nextPath?: string;
  initialName?: string;
  userEmail?: string;
}

const TOTAL_STEPS = ONBOARDING_QUESTIONS.length;

function getStepSubtitle(step: 1 | 2 | 3 | 4, firstName: string): string {
  switch (step) {
    case 1:
      return "Takes under a minute—just four brief prompts before opening your dashboard.";
    case 2:
      return firstName
        ? `Nice to meet you, ${firstName}. Tell us what brings you to AutoMATA.`
        : "Tell us what brings you to AutoMATA.";
    case 3:
      return firstName
        ? `Looking ahead, ${firstName}—what path are you working toward?`
        : "Looking ahead—what path are you working toward?";
    case 4:
      return firstName
        ? `Last one, ${firstName}. What makes that future meaningful to you?`
        : "Last one. What makes that future meaningful to you?";
  }
}

export function OnboardingPage({
  nextPath = "/dashboard",
  initialName = "",
  userEmail,
}: OnboardingPageProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<OnboardingAnswers>({
    fullName: initialName,
    hopesAndWhy: "",
    aspiration: "",
    aspirationWhy: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const currentQuestion = ONBOARDING_QUESTIONS[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === TOTAL_STEPS - 1;
  const currentValue = answers[currentQuestion.field];
  const trimmedLength = currentValue.trim().length;
  const overMaxLength = trimmedLength > currentQuestion.maxLength;
  const firstName = getFirstName(answers.fullName);

  const inputId = `onboarding-${currentQuestion.field}`;
  const hintId = `onboarding-${currentQuestion.field}-hint`;
  const errorId = `onboarding-${currentQuestion.field}-error`;
  const describedBy = error ? `${hintId} ${errorId}` : hintId;

  useEffect(() => {
    const activeField =
      currentQuestion.inputType === "textarea"
        ? textareaRef.current
        : inputRef.current;
    if (!activeField) return;
    activeField.focus();
    const length = activeField.value.length;
    try {
      activeField.setSelectionRange(length, length);
    } catch {
      // Ignore selection errors if unsupported.
    }
  }, [stepIndex, currentQuestion.inputType]);

  function focusActiveField() {
    const activeField =
      currentQuestion.inputType === "textarea"
        ? textareaRef.current
        : inputRef.current;
    activeField?.focus();
  }

  function handleValueChange(nextValue: string) {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.field]: nextValue,
    }));
    if (error) {
      setError(null);
    }
  }

  function handleBack() {
    if (isFirstStep || submitting) return;
    setError(null);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }

  async function submitAllAnswers() {
    if (submitting) return;

    const validation = validateOnboardingAnswers(answers);
    if (!validation.valid) {
      const targetIndex = ONBOARDING_QUESTIONS.findIndex(
        (item) => item.field === validation.field,
      );
      if (targetIndex !== -1 && targetIndex !== stepIndex) {
        setStepIndex(targetIndex);
      } else {
        focusActiveField();
      }
      setError(validation.error);
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(validation.data),
      });

      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        field?: OnboardingField | null;
      } | null;

      if (!response.ok) {
        if (body?.field) {
          const fieldIndex = ONBOARDING_QUESTIONS.findIndex(
            (item) => item.field === body.field,
          );
          if (fieldIndex !== -1 && fieldIndex !== stepIndex) {
            setStepIndex(fieldIndex);
          }
        }
        setError(
          body?.error ?? "Could not save your onboarding answers. Please try again.",
        );
        setSubmitting(false);
        focusActiveField();
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Could not reach AutoMATA to save your answers. Please try again.");
      setSubmitting(false);
      focusActiveField();
    }
  }

  function handleAdvanceOrSubmit() {
    if (submitting) return;

    const stepValidation = validateOnboardingAnswer(
      currentQuestion.field,
      currentValue,
    );
    if (!stepValidation.valid) {
      setError(stepValidation.error);
      focusActiveField();
      return;
    }

    if (!isLastStep) {
      setError(null);
      setStepIndex((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
      return;
    }

    void submitAllAnswers();
  }

  function handleFormSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    handleAdvanceOrSubmit();
  }

  function handleTextareaKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      handleAdvanceOrSubmit();
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = getBrowserSupabaseClient();
      clearGuestSession();
      if (supabase) {
        await supabase.auth.signOut();
      }
      router.push("/signin");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const showCharCounter =
    currentQuestion.inputType === "textarea"
      ? trimmedLength > 0
      : overMaxLength || trimmedLength > currentQuestion.maxLength * 0.8;

  return (
    <AuthSplitLayout
      headingId="onboarding-heading"
      heading={currentQuestion.question}
      subtitle={getStepSubtitle(currentQuestion.step, firstName)}
      imageSrc="/images/libraryhall.jpg"
      imageAlt="Gothic collegiate reading hall with vaulted timber ceilings, stained glass windows, hanging bronze chandeliers, and wooden study tables"
      eyebrow={
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#C8A85A]/30 bg-[#161923] px-3 py-1 text-xs font-medium text-[#DFC278]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#DFC278]"
              />
              <span>Just 4 quick questions</span>
            </span>

            <span className="font-mono text-xs tracking-[0.12em] text-[#A1A6B3] uppercase">
              Question {currentQuestion.step} of {TOTAL_STEPS}
            </span>
          </div>

          <div
            role="progressbar"
            aria-label="Onboarding progress"
            aria-valuemin={1}
            aria-valuemax={TOTAL_STEPS}
            aria-valuenow={currentQuestion.step}
            aria-valuetext={`Question ${currentQuestion.step} of ${TOTAL_STEPS}`}
            className="mt-3 grid grid-cols-4 gap-2"
          >
            {ONBOARDING_QUESTIONS.map((item, idx) => {
              const isCompleted = idx < stepIndex;
              const isCurrent = idx === stepIndex;
              return (
                <span
                  key={item.field}
                  className={`h-1.5 rounded-full transition-colors duration-300 ${
                    isCurrent
                      ? "bg-[#DFC278]"
                      : isCompleted
                        ? "bg-[#C8A85A]"
                        : "bg-[#232736]"
                  }`}
                />
              );
            })}
          </div>
        </div>
      }
      footer={
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-[#9DA3B2]">
          <span className="min-w-0 truncate">
            {userEmail ? (
              <>
                Signed in as{" "}
                <span className="text-[#D8DBE0]">{userEmail}</span>
              </>
            ) : (
              "Wrong account?"
            )}
          </span>
          <button
            type="button"
            disabled={signingOut || submitting}
            onClick={handleSignOut}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center font-medium text-[#E5E7EB] underline decoration-[#9CA3AF]/60 underline-offset-4 transition-colors hover:text-white hover:decoration-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      }
    >
      <form onSubmit={handleFormSubmit} noValidate className="mt-7 space-y-5">
        <div>
          <label htmlFor={inputId} className="sr-only">
            {currentQuestion.question}
          </label>

          {currentQuestion.inputType === "textarea" ? (
            <textarea
              ref={textareaRef}
              id={inputId}
              name={currentQuestion.field}
              rows={5}
              value={currentValue}
              disabled={submitting}
              aria-invalid={Boolean(error) || overMaxLength || undefined}
              aria-describedby={describedBy}
              onChange={(event) => handleValueChange(event.target.value)}
              onKeyDown={handleTextareaKeyDown}
              placeholder={currentQuestion.placeholder}
              className={`automata-input block min-h-[144px] w-full resize-y rounded-xl border-0 px-4 py-3.5 text-[15px] leading-[1.6] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:outline-none disabled:opacity-60 ${
                error || overMaxLength
                  ? "bg-[#2B171A] focus:bg-[#341C20]"
                  : "bg-[#171A22] hover:bg-[#1D202A] focus:bg-[#232734]"
              }`}
            />
          ) : (
            <input
              ref={inputRef}
              id={inputId}
              name={currentQuestion.field}
              type="text"
              autoComplete={currentQuestion.autoComplete}
              value={currentValue}
              disabled={submitting}
              aria-invalid={Boolean(error) || overMaxLength || undefined}
              aria-describedby={describedBy}
              onChange={(event) => handleValueChange(event.target.value)}
              placeholder={currentQuestion.placeholder}
              className={`automata-input block h-[52px] w-full rounded-xl border-0 px-4 text-[15px] text-[#F5F1E8] placeholder:text-[#8E96AB] transition-colors focus:outline-none disabled:opacity-60 ${
                error || overMaxLength
                  ? "bg-[#2B171A] focus:bg-[#341C20]"
                  : "bg-[#171A22] hover:bg-[#1D202A] focus:bg-[#232734]"
              }`}
            />
          )}

          <div className="mt-2 flex items-center justify-between gap-3 px-1 text-xs">
            <p id={hintId} className="text-[#8E96AB]">
              {currentQuestion.inputType === "textarea"
                ? isLastStep
                  ? "Press ⌘/Ctrl + Enter to finish"
                  : "Press ⌘/Ctrl + Enter to continue"
                : "Press Enter to continue"}
            </p>
            {showCharCounter && (
              <span
                className={`font-mono ${
                  overMaxLength ? "text-[#F3B4B4]" : "text-[#8E96AB]"
                }`}
              >
                {trimmedLength} / {currentQuestion.maxLength}
              </span>
            )}
          </div>
        </div>

        {error && (
          <div
            id={errorId}
            role="alert"
            className="rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-relaxed text-[#F3B4B4]"
          >
            {error}
          </div>
        )}

        <div className="flex items-center gap-3 pt-1">
          {!isFirstStep && (
            <button
              type="button"
              disabled={submitting}
              onClick={handleBack}
              className="flex h-[48px] min-w-[104px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border-0 bg-[#171A22] px-4 text-[15px] font-medium text-[#D8DBE0] transition-colors hover:bg-[#1D202A] active:bg-[#232734] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span aria-hidden="true">←</span>
              <span>Back</span>
            </button>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-[48px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-0 bg-[#D8DBE0] px-5 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? (
              <span>Saving...</span>
            ) : isLastStep ? (
              <>
                <span>
                  {nextPath.startsWith("/practice")
                    ? "Finish & Start Practicing"
                    : "Finish & Go to Dashboard"}
                </span>
                <span aria-hidden="true">→</span>
              </>
            ) : (
              <>
                <span>Continue</span>
                <span aria-hidden="true">→</span>
              </>
            )}
          </button>
        </div>
      </form>
    </AuthSplitLayout>
  );
}
