"use client";

import type { AnswerType, Problem } from "@/types/problem";
import { KatexRenderer } from "./KatexRenderer";
import { Card } from "./ui/Card";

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
    <Card className="border-transparent p-5 sm:p-6">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-[#8E96AB]">
          <span className="font-mono text-[#D5D6D8]">Problem {num}</span>
          <span>{problem.topic}</span>
          <span>{FORMAT_LABELS[problem.answerType]}</span>
          {solved && (
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
              <span>Solved</span>
            </span>
          )}
        </div>
        <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#F3F4F6]">
          {problem.title}
        </h2>
      </div>

      <div className="mt-5 rounded-lg bg-[#090A0E] px-5 py-5 text-base text-[#F3F4F6]">
        <KatexRenderer latex={problem.promptLatex} displayMode />
      </div>
    </Card>
  );
}
