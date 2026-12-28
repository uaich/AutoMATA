import { describe, expect, it } from "vitest";
import {
  getFirstName,
  hasCompletedOnboarding,
  ONBOARDING_QUESTIONS,
  validateOnboardingAnswer,
  validateOnboardingAnswers,
} from "./onboarding";

describe("onboarding questions metadata", () => {
  it("defines exactly 4 questions in the required order with exact wording", () => {
    expect(ONBOARDING_QUESTIONS).toHaveLength(4);
    expect(ONBOARDING_QUESTIONS.map((q) => q.step)).toEqual([1, 2, 3, 4]);
    expect(ONBOARDING_QUESTIONS.map((q) => q.field)).toEqual([
      "fullName",
      "hopesAndWhy",
      "aspiration",
      "aspirationWhy",
    ]);
    expect(ONBOARDING_QUESTIONS.map((q) => q.question)).toEqual([
      "What’s your name?",
      "What do you hope to get out of this and why?",
      "What do you want to be?",
      "Why do you want to be it?",
    ]);
    expect(ONBOARDING_QUESTIONS[0].inputType).toBe("text");
    expect(ONBOARDING_QUESTIONS[0].autoComplete).toBe("name");
    expect(ONBOARDING_QUESTIONS[1].inputType).toBe("textarea");
    expect(ONBOARDING_QUESTIONS[2].inputType).toBe("text");
    expect(ONBOARDING_QUESTIONS[3].inputType).toBe("textarea");
  });
});

describe("validateOnboardingAnswer", () => {
  it("rejects empty, whitespace-only, and non-string answers", () => {
    expect(validateOnboardingAnswer("fullName", "").valid).toBe(false);
    expect(validateOnboardingAnswer("fullName", "   \n\t  ").valid).toBe(false);
    expect(validateOnboardingAnswer("fullName", null).valid).toBe(false);
    expect(validateOnboardingAnswer("hopesAndWhy", "   ").valid).toBe(false);
    expect(validateOnboardingAnswer("aspiration", undefined).valid).toBe(false);
    expect(validateOnboardingAnswer("aspirationWhy", 42).valid).toBe(false);
  });

  it("trims valid answers and enforces per-field max lengths", () => {
    expect(validateOnboardingAnswer("fullName", "  Ada Lovelace  ")).toEqual({
      valid: true,
      value: "Ada Lovelace",
      error: null,
    });

    expect(validateOnboardingAnswer("fullName", "a".repeat(120)).valid).toBe(true);
    const overName = validateOnboardingAnswer("fullName", "a".repeat(121));
    expect(overName.valid).toBe(false);
    expect(overName.error).toContain("120");

    expect(validateOnboardingAnswer("aspiration", "a".repeat(200)).valid).toBe(true);
    expect(validateOnboardingAnswer("aspiration", "a".repeat(201)).valid).toBe(false);

    expect(validateOnboardingAnswer("hopesAndWhy", "a".repeat(2000)).valid).toBe(true);
    expect(validateOnboardingAnswer("hopesAndWhy", "a".repeat(2001)).valid).toBe(false);

    expect(validateOnboardingAnswer("aspirationWhy", "a".repeat(2000)).valid).toBe(true);
    expect(validateOnboardingAnswer("aspirationWhy", "a".repeat(2001)).valid).toBe(false);
  });
});

describe("validateOnboardingAnswers", () => {
  it("validates and trims all four fields when complete", () => {
    const result = validateOnboardingAnswers({
      fullName: "  Uday Aich ",
      hopesAndWhy: "  Master MA 261 vector calculus for the final.  ",
      aspiration: "  Robotics researcher  ",
      aspirationWhy: "  I love building machines that reason about the physical world. ",
    });

    expect(result).toEqual({
      valid: true,
      field: null,
      error: null,
      data: {
        fullName: "Uday Aich",
        hopesAndWhy: "Master MA 261 vector calculus for the final.",
        aspiration: "Robotics researcher",
        aspirationWhy: "I love building machines that reason about the physical world.",
      },
    });
  });

  it("reports the first invalid field in step order", () => {
    const missingAll = validateOnboardingAnswers(null);
    expect(missingAll.valid).toBe(false);
    if (!missingAll.valid) {
      expect(missingAll.field).toBe("fullName");
    }

    const missingThird = validateOnboardingAnswers({
      fullName: "Ada Lovelace",
      hopesAndWhy: "Master multivariable calculus.",
      aspiration: "   ",
      aspirationWhy: "Curiosity.",
    });
    expect(missingThird.valid).toBe(false);
    if (!missingThird.valid) {
      expect(missingThird.field).toBe("aspiration");
    }

    const tooLongFourth = validateOnboardingAnswers({
      fullName: "Ada Lovelace",
      hopesAndWhy: "Master multivariable calculus.",
      aspiration: "Mathematician",
      aspirationWhy: "x".repeat(2001),
    });
    expect(tooLongFourth.valid).toBe(false);
    if (!tooLongFourth.valid) {
      expect(tooLongFourth.field).toBe("aspirationWhy");
    }
  });
});

describe("hasCompletedOnboarding & getFirstName", () => {
  it("checks for a non-empty onboarding_completed_at timestamp", () => {
    expect(hasCompletedOnboarding(null)).toBe(false);
    expect(hasCompletedOnboarding(undefined)).toBe(false);
    expect(hasCompletedOnboarding({})).toBe(false);
    expect(hasCompletedOnboarding({ onboarding_completed_at: null })).toBe(false);
    expect(hasCompletedOnboarding({ onboarding_completed_at: "   " })).toBe(false);
    expect(
      hasCompletedOnboarding({ onboarding_completed_at: "2026-12-28T12:00:00.000Z" }),
    ).toBe(true);
  });

  it("extracts the first name safely for subtle personalization", () => {
    expect(getFirstName("Ada Lovelace")).toBe("Ada");
    expect(getFirstName("   Grace   Murray Hopper  ")).toBe("Grace");
    expect(getFirstName("Euler")).toBe("Euler");
    expect(getFirstName("   ")).toBe("");
    expect(getFirstName(null)).toBe("");
    expect(getFirstName(undefined)).toBe("");
  });
});
