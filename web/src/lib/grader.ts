import type { GradeRequest, GradeResponse } from "@/types/problem";

export const SOLVED_STORAGE_KEY = "automata:ma261:solved:v1";

export function getGraderUrl(): string {
  const raw = process.env.NEXT_PUBLIC_GRADER_URL ?? "http://localhost:8000";
  return raw.replace(/\/+$/, "");
}

export async function submitAnswer(
  payload: GradeRequest,
  fetchImpl: typeof fetch = fetch,
): Promise<GradeResponse> {
  const baseUrl = getGraderUrl();
  try {
    const response = await fetchImpl(`${baseUrl}/grade`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      return {
        correct: false,
        parsed_student_latex: "",
        error: `Grading API returned HTTP ${response.status}. Please try again.`,
      };
    }
    const data = (await response.json()) as GradeResponse;
    return {
      correct: Boolean(data.correct),
      parsed_student_latex: typeof data.parsed_student_latex === "string" ? data.parsed_student_latex : "",
      error: typeof data.error === "string" ? data.error : null,
    };
  } catch {
    return {
      correct: false,
      parsed_student_latex: "",
      error: `Could not reach the grading API at ${baseUrl}. Ensure the FastAPI server is running.`,
    };
  }
}

export function loadSolvedIds(storage?: Pick<Storage, "getItem">): Set<string> {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const raw = target?.getItem(SOLVED_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set();
  }
}

export function saveSolvedIds(ids: Set<string>, storage?: Pick<Storage, "setItem">): void {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    target?.setItem(SOLVED_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}
