import { describe, expect, it } from "vitest";
import { COURSES, DEFAULT_SAVED_COURSE_IDS } from "@/data/courses";
import {
  SAVED_COURSES_STORAGE_KEY,
  filterCourses,
  getMyLearningCourses,
  loadSavedCourseIds,
  saveSavedCourseIds,
} from "./courses";

describe("dashboard course catalog, filtering, and saved state", () => {
  it("matches the 8-card 4x2 dashboard layout with unique ids and live MA 261 links", () => {
    expect(COURSES).toHaveLength(8);
    expect(new Set(COURSES.map((c) => c.id)).size).toBe(8);

    const calcCount = COURSES.filter((c) => c.subject === "calculus").length;
    const javaCount = COURSES.filter((c) => c.subject === "java").length;
    const pythonCount = COURSES.filter((c) => c.subject === "python").length;
    expect({ calcCount, javaCount, pythonCount }).toEqual({
      calcCount: 2,
      javaCount: 2,
      pythonCount: 4,
    });

    const liveCourses = COURSES.filter((c) => c.status === "live");
    expect(liveCourses).toHaveLength(2);
    for (const course of liveCourses) {
      expect(course.href).toMatch(/^\/practice/);
    }
  });

  it("filters courses with single and multi-token queries across titles, codes, and topics", () => {
    expect(filterCourses(COURSES, "")).toHaveLength(8);
    expect(filterCourses(COURSES, "   ")).toHaveLength(8);

    const javaMatches = filterCourses(COURSES, "java");
    expect(javaMatches).toHaveLength(2);
    expect(javaMatches.every((c) => c.subject === "java")).toBe(true);

    const sympyMatches = filterCourses(COURSES, "python sympy");
    expect(sympyMatches).toHaveLength(1);
    expect(sympyMatches[0]?.id).toBe("py201-python-sympy");

    const calcIntegralMatches = filterCourses(COURSES, "ma 261 integral");
    expect(calcIntegralMatches).toHaveLength(1);
    expect(calcIntegralMatches[0]?.id).toBe("ma261-double-integrals");

    expect(filterCourses(COURSES, "quantum-biology-xyz")).toHaveLength(0);
  });

  it("returns saved courses and includes live MA 261 courses when the user has progress", () => {
    expect(getMyLearningCourses(COURSES, new Set(), 0)).toHaveLength(0);

    const withSaved = getMyLearningCourses(
      COURSES,
      new Set(["cs180-java-oop", "py101-python-core"]),
      0,
    );
    expect(withSaved.map((c) => c.id)).toEqual(["cs180-java-oop", "py101-python-core"]);

    const withProgress = getMyLearningCourses(
      COURSES,
      new Set(["cs180-java-oop"]),
      2,
    );
    expect(withProgress.map((c) => c.id)).toEqual([
      "ma261-multivariate-calculus",
      "cs180-java-oop",
      "ma261-double-integrals",
    ]);
  });

  it("persists saved course ids safely and preserves explicit empty lists", () => {
    const map = new Map<string, string>();
    const storage = {
      getItem: (key: string) => map.get(key) ?? null,
      setItem: (key: string, value: string) => void map.set(key, value),
    };

    // Unset storage seeds default live MA 261 course.
    expect([...loadSavedCourseIds(storage)]).toEqual([...DEFAULT_SAVED_COURSE_IDS]);

    // Explicitly saving an empty list stays empty instead of re-seeding defaults.
    saveSavedCourseIds(new Set(), storage);
    expect([...loadSavedCourseIds(storage)]).toEqual([]);

    saveSavedCourseIds(new Set(["py201-python-sympy", "ma261-multivariate-calculus"]), storage);
    expect(loadSavedCourseIds(storage)).toEqual(
      new Set(["py201-python-sympy", "ma261-multivariate-calculus"]),
    );

    // Corrupted JSON falls back cleanly to defaults.
    map.set(SAVED_COURSES_STORAGE_KEY, "{broken");
    expect([...loadSavedCourseIds(storage)]).toEqual([...DEFAULT_SAVED_COURSE_IDS]);
  });
});
