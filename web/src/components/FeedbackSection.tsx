"use client";

import type { GradeResponse } from "@/types/problem";
import { KatexRenderer } from "./KatexRenderer";

interface FeedbackSectionProps {
  result: GradeResponse | null;
}

export function FeedbackSection({ result }: FeedbackSectionProps) {
  if (!result) return null;

  const hasError = Boolean(result.error);
  const bannerClasses = result.correct
    ? "bg-emerald-500/8 text-emerald-200"
    : hasError
      ? "bg-amber-500/8 text-amber-200"
      : "bg-rose-500/8 text-rose-200";

  const statusLabel = result.correct ? "Correct" : hasError ? "Check input" : "Incorrect";
  const statusDetail = result.correct
    ? "Symbolically equivalent to the expected solution."
    : hasError
      ? result.error
      : "Not equivalent to the expected solution. Verify signs, factors, and terms.";

  return (
    <div className="space-y-3" aria-live="polite">
      <div role="status" className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ${bannerClasses}`}>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mt-0.5 h-4 w-4 shrink-0"
        >
          {result.correct ? (
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
          ) : (
            <>
              <circle cx="8" cy="8" r="6" />
              <path d="M8 5v3.5M8 11h.01" />
            </>
          )}
        </svg>
        <div className="min-w-0">
          <span className="font-normal">{statusLabel}</span>
          <span className="ml-2 text-[#D5D6D8]">{statusDetail}</span>
        </div>
      </div>

      {result.parsed_student_latex && (
        <div className="rounded-lg bg-[#090A0E] px-4 py-3">
          <p className="text-xs font-normal text-[#8E96AB]">
            Parsed interpretation
          </p>
          <div className="mt-2 text-base text-[#F3F4F6]">
            <KatexRenderer latex={result.parsed_student_latex} displayMode />
          </div>
        </div>
      )}
    </div>
  );
}
