"use client";

import type { MutableRefObject } from "react";
import type { GradeResponse } from "@/types/problem";
import { FeedbackSection } from "./FeedbackSection";
import { MathInput, type MathInputHandle } from "./MathInput";
import { QuickInsertBar } from "./QuickInsertBar";

interface AnswerPanelProps {
  value: string;
  onChange: (latex: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  submitting: boolean;
  result: GradeResponse | null;
  controllerRef: MutableRefObject<MathInputHandle | null>;
}

export function AnswerPanel({
  value,
  onChange,
  onSubmit,
  onClear,
  submitting,
  result,
  controllerRef,
}: AnswerPanelProps) {
  const handleInsert = (snippet: string) => {
    controllerRef.current?.insertLatex(snippet);
  };

  return (
    <section className="space-y-4 rounded-xl border border-[#232736] bg-[#11131A] p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium uppercase tracking-wider text-[#8E96AB]">
          Your Answer
        </label>
        <span className="font-mono text-[11px] text-[#8E96AB]">Ctrl / ⌘ + Enter to submit</span>
      </div>

      <MathInput
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        disabled={submitting}
        controllerRef={controllerRef}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <QuickInsertBar onInsert={handleInsert} disabled={submitting} />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClear}
            disabled={submitting || !value}
            className="rounded-lg border border-[#232736] bg-[#161923] px-3.5 py-2 text-xs font-medium text-[#8E96AB] transition-colors hover:border-[#8E96AB]/50 hover:text-[#F3F4F6] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={submitting || !value.trim()}
            className="rounded-lg bg-[#C8A85A] px-4 py-2 text-xs font-semibold text-[#090A0E] transition-colors hover:bg-[#DFC278] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {submitting ? "Grading…" : "Submit Answer"}
          </button>
        </div>
      </div>

      <FeedbackSection result={result} />
    </section>
  );
}
