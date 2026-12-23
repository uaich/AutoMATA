import { afterEach, describe, expect, it } from "vitest";
import { getGraderUrl, loadSolvedIds, saveSolvedIds, submitAnswer } from "./grader";

describe("grader client and storage helpers", () => {
  const originalUrl = process.env.NEXT_PUBLIC_GRADER_URL;

  afterEach(() => {
    if (originalUrl === undefined) delete process.env.NEXT_PUBLIC_GRADER_URL;
    else process.env.NEXT_PUBLIC_GRADER_URL = originalUrl;
  });

  it("resolves grader URL from env and trims trailing slashes", () => {
    delete process.env.NEXT_PUBLIC_GRADER_URL;
    expect(getGraderUrl()).toBe("http://localhost:8000");

    process.env.NEXT_PUBLIC_GRADER_URL = "http://127.0.0.1:8123///";
    expect(getGraderUrl()).toBe("http://127.0.0.1:8123");
  });

  it("submits grading payloads and handles HTTP and network errors cleanly", async () => {
    const okFetch = (async () =>
      new Response(
        JSON.stringify({ correct: true, parsed_student_latex: "2 x", error: null }),
        { status: 200 },
      )) as unknown as typeof fetch;

    const ok = await submitAnswer(
      { student_latex: "2x", expected_latex: "2x", answer_type: "expression" },
      okFetch,
    );
    expect(ok).toEqual({ correct: true, parsed_student_latex: "2 x", error: null });

    const failStatus = (async () => new Response("err", { status: 502 })) as unknown as typeof fetch;
    const httpErr = await submitAnswer(
      { student_latex: "x", expected_latex: "x", answer_type: "expression" },
      failStatus,
    );
    expect(httpErr.correct).toBe(false);
    expect(httpErr.error).toContain("502");

    const offline = (async () => {
      throw new Error("ECONNREFUSED");
    }) as unknown as typeof fetch;
    const netErr = await submitAnswer(
      { student_latex: "x", expected_latex: "x", answer_type: "expression" },
      offline,
    );
    expect(netErr.correct).toBe(false);
    expect(netErr.error).toContain("Could not reach the grading API");
  });

  it("persists solved IDs safely and ignores corrupted storage values", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, v),
    };

    expect([...loadSolvedIds(storage)]).toEqual([]);
    saveSolvedIds(new Set(["ma261-01-chain-rule", "ma261-03-tangent-plane"]), storage);
    expect(loadSolvedIds(storage)).toEqual(
      new Set(["ma261-01-chain-rule", "ma261-03-tangent-plane"]),
    );

    map.set("automata:ma261:solved:v1", "{bad-json");
    expect([...loadSolvedIds(storage)]).toEqual([]);
  });
});
