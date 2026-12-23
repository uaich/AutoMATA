"use client";

import type { AnswerType, Problem } from "@/types/problem";
import { KatexRenderer } from "./KatexRenderer";

const FORMAT_LABELS: Record<AnswerType, string> = {
  expression: "Expression",
  vector: "Vector ⟨a, b, c⟩",
  equation: "Equation",
};

interface ProblemCardProps {
  problem: Problem;
  index: number;
  solved: boolean;
}

export function ProblemCard({ problem, index, solved }: ProblemCardProps) {
  const num = String(index + 1).padStart(2, "0");

  return (
    <section className="rounded-xl border border-[#232736] bg-[#11131A] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5 text-xs">
            <span className="font-mono font-medium text-[#DFC278]">Problem {num}</span>
            <span className="text-[#232736]">/</span>
            <span className="text-[#8E96AB]">{problem.topic}</span>
          </div>
          <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-[#F3F4F6]">
            {problem.title}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          {solved && (
            <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-300">
              Solved
            </span>
          )}
          <span className="rounded-full border border-[#C8A85A]/40 bg-[#C8A85A]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#DFC278]">
            {FORMAT_LABELS[problem.answerType]}
          </span>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-[#232736] bg-[#090A0E] px-5 py-5 text-base text-[#F3F4F6]">
        <KatexRenderer latex={problem.promptLatex} displayMode />
      </div>
    </section>
  );
}
