import katex from "katex";
import { describe, expect, it } from "vitest";
import { PROBLEMS } from "./problems";

describe("Purdue MA 261 seeded problems", () => {
  it("contains 5 unique problems covering expression, vector, and equation types", () => {
    expect(PROBLEMS).toHaveLength(5);
    const ids = new Set(PROBLEMS.map((p) => p.id));
    expect(ids.size).toBe(5);

    const types = new Set(PROBLEMS.map((p) => p.answerType));
    expect(types).toEqual(new Set(["expression", "vector", "equation"]));

    for (const problem of PROBLEMS) {
      expect(problem.title.trim().length).toBeGreaterThan(0);
      expect(problem.topic.trim().length).toBeGreaterThan(0);
      expect(problem.hint.trim().length).toBeGreaterThan(0);
      expect(problem.solutionStepsLatex.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("renders every prompt, expected answer, and solution step cleanly in KaTeX", () => {
    for (const problem of PROBLEMS) {
      expect(() =>
        katex.renderToString(problem.promptLatex, { displayMode: true, throwOnError: true }),
      ).not.toThrow();
      expect(() =>
        katex.renderToString(problem.expectedLatex, { displayMode: false, throwOnError: true }),
      ).not.toThrow();
      for (const step of problem.solutionStepsLatex) {
        expect(() =>
          katex.renderToString(step, { displayMode: true, throwOnError: true }),
        ).not.toThrow();
      }
    }
  });
});
