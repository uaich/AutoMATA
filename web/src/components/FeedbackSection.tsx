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
    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
    : hasError
      ? "border-amber-500/40 bg-amber-500/10 text-amber-200"
      : "border-rose-500/40 bg-rose-500/10 text-rose-200";

  const statusLabel = result.correct ? "Correct" : hasError ? "Check Input" : "Incorrect";
  const statusDetail = result.correct
    ? "Your answer is symbolically equivalent to the expected solution."
    : hasError
      ? result.error
      : "Not equivalent to the expected solution. Verify signs, factors, and terms.";

  return (
    <div className="space-y-3" aria-live="polite">
      <div role="status" className={`rounded-lg border px-4 py-3 text-sm ${bannerClasses}`}>
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">
            {statusLabel}
          </span>
          <span className="text-sm opacity-95">{statusDetail}</span>
        </div>
      </div>

      {result.parsed_student_latex && (
        <div className="rounded-lg border border-[#232736] bg-[#161923] px-4 py-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#8E96AB]">
            SymPy Parsed Interpretation
          </p>
          <div className="mt-2 text-base text-[#F3F4F6]">
            <KatexRenderer latex={result.parsed_student_latex} displayMode />
          </div>
          <p className="mt-2 truncate font-mono text-xs text-[#8E96AB]">
            {result.parsed_student_latex}
          </p>
        </div>
      )}
    </div>
  );
}
