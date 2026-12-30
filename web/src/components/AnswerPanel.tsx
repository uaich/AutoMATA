"use client";

import type { MutableRefObject } from "react";
import type { GradeResponse } from "@/types/problem";
import { FeedbackSection } from "./FeedbackSection";
import { MathInput, type MathInputHandle } from "./MathInput";
import { QuickInsertBar } from "./QuickInsertBar";
import { Button } from "./ui/Button";
import { Card } from "./ui/Card";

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
    <Card className="space-y-4 p-5 sm:p-6">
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
          <Button
            variant="secondary"
            size="sm"
            onClick={onClear}
            disabled={submitting || !value}
            className="h-9"
          >
            Clear
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onSubmit}
            disabled={submitting || !value.trim()}
            className="h-9"
          >
            {submitting ? "Grading…" : "Submit Answer"}
          </Button>
        </div>
      </div>

      <FeedbackSection result={result} />
    </Card>
  );
}
