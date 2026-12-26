"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadSolvedIds, saveSolvedIds, submitAnswer } from "@/lib/grader";
import type { GradeResponse, Problem } from "@/types/problem";
import { AnswerPanel } from "./AnswerPanel";
import { CollapsiblePanel } from "./CollapsiblePanel";
import { KatexRenderer } from "./KatexRenderer";
import type { MathInputHandle } from "./MathInput";
import { ProblemCard } from "./ProblemCard";
import { Sidebar } from "./Sidebar";

interface PracticeWorkspaceProps {
  problems: Problem[];
  initialProblemId?: string;
}

export function PracticeWorkspace({ problems, initialProblemId }: PracticeWorkspaceProps) {
  const resolvedInitialId =
    initialProblemId && problems.some((p) => p.id === initialProblemId)
      ? initialProblemId
      : (problems[0]?.id ?? "");
  const [selectedId, setSelectedId] = useState<string>(resolvedInitialId);
  const [solvedIds, setSolvedIds] = useState<Set<string>>(() => new Set());
  const [hydrated, setHydrated] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, GradeResponse | null>>({});
  const [submitting, setSubmitting] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const controllerRef = useRef<MathInputHandle | null>(null);

  useEffect(() => {
    setSolvedIds(loadSolvedIds());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) saveSolvedIds(solvedIds);
  }, [hydrated, solvedIds]);

  const activeIndex = Math.max(0, problems.findIndex((p) => p.id === selectedId));
  const problem = problems[activeIndex] ?? problems[0];
  const currentDraft = problem ? (drafts[problem.id] ?? "") : "";
  const currentResult = problem ? (results[problem.id] ?? null) : null;

  const handleSelect = (id: string) => {
    setSelectedId(id);
    setHintOpen(false);
    setSolutionOpen(false);
  };

  const handleDraftChange = useCallback(
    (latex: string) => {
      if (!problem) return;
      setDrafts((prev) => ({ ...prev, [problem.id]: latex }));
    },
    [problem],
  );

  const handleClear = useCallback(() => {
    if (!problem) return;
    controllerRef.current?.clear();
    setDrafts((prev) => ({ ...prev, [problem.id]: "" }));
    setResults((prev) => ({ ...prev, [problem.id]: null }));
  }, [problem]);

  const handleSubmit = useCallback(async () => {
    if (!problem || submitting || !currentDraft.trim()) return;
    setSubmitting(true);
    const response = await submitAnswer({
      student_latex: currentDraft,
      expected_latex: problem.expectedLatex,
      answer_type: problem.answerType,
    });
    setResults((prev) => ({ ...prev, [problem.id]: response }));
    if (response.correct) {
      setSolvedIds((prev) => {
        const next = new Set(prev);
        next.add(problem.id);
        return next;
      });
    }
    setSubmitting(false);
  }, [problem, submitting, currentDraft]);

  if (!problem) return null;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar
        problems={problems}
        selectedId={problem.id}
        solvedIds={solvedIds}
        onSelect={handleSelect}
      />

      <main className="flex-1 px-4 py-6 sm:px-8 lg:px-12 lg:py-10">
        <div className="mx-auto max-w-3xl space-y-5">
          <ProblemCard
            problem={problem}
            index={activeIndex}
            solved={solvedIds.has(problem.id)}
          />

          <AnswerPanel
            value={currentDraft}
            onChange={handleDraftChange}
            onSubmit={handleSubmit}
            onClear={handleClear}
            submitting={submitting}
            result={currentResult}
            controllerRef={controllerRef}
          />

          <div className="space-y-3">
            <CollapsiblePanel
              title="Hint"
              subtitle="Conceptual guidance"
              open={hintOpen}
              onToggle={() => setHintOpen((prev) => !prev)}
            >
              <p className="leading-relaxed text-[#D4D8E3]">{problem.hint}</p>
            </CollapsiblePanel>

            <CollapsiblePanel
              title="Step-by-Step Solution"
              subtitle={`${problem.solutionStepsLatex.length} steps`}
              open={solutionOpen}
              onToggle={() => setSolutionOpen((prev) => !prev)}
            >
              <ol className="space-y-3">
                {problem.solutionStepsLatex.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-lg border border-[#232736] bg-[#090A0E] px-4 py-3"
                  >
                    <span className="mt-1 font-mono text-xs text-[#C8A85A]">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1 overflow-x-auto text-[#F3F4F6]">
                      <KatexRenderer latex={step} displayMode />
                    </div>
                  </li>
                ))}
              </ol>
            </CollapsiblePanel>
          </div>
        </div>
      </main>
    </div>
  );
}
