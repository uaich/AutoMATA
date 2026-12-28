export type OnboardingField =
  | "fullName"
  | "hopesAndWhy"
  | "aspiration"
  | "aspirationWhy";

export type OnboardingInputType = "text" | "textarea";

export interface OnboardingQuestion {
  step: 1 | 2 | 3 | 4;
  field: OnboardingField;
  question: string;
  placeholder: string;
  inputType: OnboardingInputType;
  maxLength: number;
  autoComplete?: string;
  emptyError: string;
}

export type OnboardingAnswers = Record<OnboardingField, string>;

export interface OnboardingFieldValidationResult {
  valid: boolean;
  value: string;
  error: string | null;
}

export type OnboardingValidationResult =
  | {
      valid: true;
      field: null;
      error: null;
      data: OnboardingAnswers;
    }
  | {
      valid: false;
      field: OnboardingField;
      error: string;
      data: null;
    };

export interface OnboardingProfileRecord {
  onboarding_completed_at?: string | null;
}

export const ONBOARDING_QUESTIONS: readonly OnboardingQuestion[] = [
  {
    step: 1,
    field: "fullName",
    question: "What’s your name?",
    placeholder: "Your name",
    inputType: "text",
    maxLength: 120,
    autoComplete: "name",
    emptyError: "Please enter your name.",
  },
  {
    step: 2,
    field: "hopesAndWhy",
    question: "What do you hope to get out of this and why?",
    placeholder:
      "Master vector calculus before Exam 2, build intuition for Stokes’ and Divergence theorems, and feel steady walking into the final...",
    inputType: "textarea",
    maxLength: 2000,
    emptyError: "Please share what you hope to get out of AutoMATA and why.",
  },
  {
    step: 3,
    field: "aspiration",
    question: "What do you want to be?",
    placeholder: "Aerospace engineer, researcher, founder, physician...",
    inputType: "text",
    maxLength: 200,
    emptyError: "Please share what you want to be.",
  },
  {
    step: 4,
    field: "aspirationWhy",
    question: "Why do you want to be it?",
    placeholder:
      "The problems you want to solve, the people you want to help, or the kind of work that pulls you in...",
    inputType: "textarea",
    maxLength: 2000,
    emptyError: "Please share why you want to pursue that path.",
  },
] as const;

const QUESTION_BY_FIELD: Record<OnboardingField, OnboardingQuestion> = {
  fullName: ONBOARDING_QUESTIONS[0],
  hopesAndWhy: ONBOARDING_QUESTIONS[1],
  aspiration: ONBOARDING_QUESTIONS[2],
  aspirationWhy: ONBOARDING_QUESTIONS[3],
};

export function validateOnboardingAnswer(
  field: OnboardingField,
  rawValue: unknown,
): OnboardingFieldValidationResult {
  const question = QUESTION_BY_FIELD[field];

  if (typeof rawValue !== "string") {
    return {
      valid: false,
      value: "",
      error: question.emptyError,
    };
  }

  const trimmed = rawValue.trim();
  if (!trimmed) {
    return {
      valid: false,
      value: "",
      error: question.emptyError,
    };
  }

  if (trimmed.length > question.maxLength) {
    return {
      valid: false,
      value: trimmed,
      error: `Please keep your answer within ${question.maxLength} characters.`,
    };
  }

  return {
    valid: true,
    value: trimmed,
    error: null,
  };
}

export function validateOnboardingAnswers(
  rawAnswers: unknown,
): OnboardingValidationResult {
  const record =
    typeof rawAnswers === "object" && rawAnswers !== null
      ? (rawAnswers as Record<string, unknown>)
      : {};

  const cleaned: Partial<OnboardingAnswers> = {};

  for (const question of ONBOARDING_QUESTIONS) {
    const result = validateOnboardingAnswer(question.field, record[question.field]);
    if (!result.valid) {
      return {
        valid: false,
        field: question.field,
        error: result.error ?? question.emptyError,
        data: null,
      };
    }
    cleaned[question.field] = result.value;
  }

  return {
    valid: true,
    field: null,
    error: null,
    data: cleaned as OnboardingAnswers,
  };
}

export function hasCompletedOnboarding(
  profile: OnboardingProfileRecord | null | undefined,
): boolean {
  return (
    typeof profile?.onboarding_completed_at === "string" &&
    profile.onboarding_completed_at.trim().length > 0
  );
}

export function getFirstName(fullName: string | null | undefined): string {
  if (typeof fullName !== "string") return "";
  const trimmed = fullName.trim();
  if (!trimmed) return "";
  return trimmed.split(/\s+/)[0] ?? "";
}
