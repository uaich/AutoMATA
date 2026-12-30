import { describe, expect, it } from "vitest";
import {
  CREATOR_TABS,
  createEmptyDraft,
  formatPricingSummary,
  formatTotalTime,
  getDraftChecklist,
  getTotalDraftMinutes,
  getTotalLessonCount,
  loadCreatorDraft,
  saveCreatorDraft,
} from "./course-creator";

describe("course creator helpers", () => {
  it("keeps the five sidebar steps aligned with the design wireframe", () => {
    expect(CREATOR_TABS.map((tab) => tab.label)).toEqual([
      "Who is this for?",
      "Curriculum",
      "Pricing",
      "Automations",
      "Finalize",
    ]);
    expect(CREATOR_TABS[0]?.heading).toBe("Intended Learners");
  });

  it("sums lesson durations and formats total course time cleanly", () => {
    const draft = createEmptyDraft("Vector Calculus Studio");
    expect(getTotalDraftMinutes(draft)).toBe(0);
    expect(formatTotalTime(0)).toBe("0 min");
    expect(formatTotalTime(45)).toBe("45 min");
    expect(formatTotalTime(60)).toBe("1 hr");
    expect(formatTotalTime(95)).toBe("1 hr 35 min");

    draft.sections = [
      {
        id: "s1",
        title: "Partial Derivatives",
        lessons: [
          { id: "l1", title: "Directional Derivatives", type: "lesson", durationMinutes: 20 },
          { id: "l2", title: "Gradient Set", type: "practice", durationMinutes: 35 },
        ],
      },
      {
        id: "s2",
        title: "Multiple Integrals",
        lessons: [
          { id: "l3", title: "Fubini Theorem", type: "video", durationMinutes: 15 },
          { id: "l4", title: "Negative guard", type: "quiz", durationMinutes: -10 },
        ],
      },
    ];

    expect(getTotalDraftMinutes(draft)).toBe(70);
    expect(getTotalLessonCount(draft)).toBe(4);
    expect(formatTotalTime(getTotalDraftMinutes(draft))).toBe("1 hr 10 min");
  });

  it("formats pricing summaries across free, paid, and seat licenses", () => {
    expect(formatPricingSummary({ pricingTier: "free", priceUsd: "49" })).toBe("Free");
    expect(formatPricingSummary({ pricingTier: "paid", priceUsd: "" })).toBe("Paid (unset)");
    expect(formatPricingSummary({ pricingTier: "paid", priceUsd: "29" })).toBe("$29");
    expect(formatPricingSummary({ pricingTier: "paid", priceUsd: "29.5" })).toBe("$29.50");
    expect(formatPricingSummary({ pricingTier: "license", priceUsd: "15" })).toBe("$15 / seat");
  });

  it("evaluates checklist completion accurately", () => {
    const empty = createEmptyDraft("");
    const emptyChecklist = getDraftChecklist(empty);
    expect(emptyChecklist.find((item) => item.id === "course-name")?.done).toBe(false);
    expect(emptyChecklist.find((item) => item.id === "learners")?.done).toBe(false);
    expect(emptyChecklist.find((item) => item.id === "curriculum")?.done).toBe(false);
    expect(emptyChecklist.find((item) => item.id === "pricing")?.done).toBe(true);
    expect(emptyChecklist.find((item) => item.id === "automations")?.done).toBe(false);

    const ready = {
      ...empty,
      courseName: "Linear Algebra Lab",
      outcomes: ["Diagonalize real symmetric matrices"],
      targetAudience: "Second-year engineering students",
      sections: [
        {
          id: "s1",
          title: "Eigenvalues",
          lessons: [
            { id: "l1", title: "Characteristic Polynomial", type: "lesson" as const, durationMinutes: 25 },
          ],
        },
      ],
      pricingTier: "paid" as const,
      priceUsd: "49",
      automationsReviewed: true,
    };

    const readyChecklist = getDraftChecklist(ready);
    expect(readyChecklist.every((item) => item.done)).toBe(true);
  });

  it("round-trips drafts through storage and guards corrupt payloads", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    };

    const draft = createEmptyDraft("Discrete Structures");
    draft.targetAudience = "CS sophomores";
    draft.sections[0]?.lessons.push({
      id: "l1",
      title: "Induction Workshop",
      type: "practice",
      durationMinutes: 40,
    });

    saveCreatorDraft("user-1:new", draft, storage);
    const loaded = loadCreatorDraft("user-1:new", "", storage);
    expect(loaded.courseName).toBe("Discrete Structures");
    expect(loaded.targetAudience).toBe("CS sophomores");
    expect(getTotalDraftMinutes(loaded)).toBe(40);

    store.set("automata:creator:draft:v1:broken", "{not-json");
    const fallback = loadCreatorDraft("broken", "Fallback Name", storage);
    expect(fallback.courseName).toBe("Fallback Name");
    expect(fallback.sections.length).toBe(1);
  });
});
