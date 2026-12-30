export type CreatorTabId =
  | "learners"
  | "curriculum"
  | "pricing"
  | "automations"
  | "finalize";

export interface CreatorTabDefinition {
  id: CreatorTabId;
  label: string;
  heading: string;
  description: string;
}

export const CREATOR_TABS: readonly CreatorTabDefinition[] = [
  {
    id: "learners",
    label: "Who is this for?",
    heading: "Intended Learners",
    description:
      "Define outcomes, prerequisites, and the audience for this course.",
  },
  {
    id: "curriculum",
    label: "Curriculum",
    heading: "Curriculum",
    description:
      "Outline sections, lessons, and durations to calculate total course time.",
  },
  {
    id: "pricing",
    label: "Pricing",
    heading: "Pricing",
    description:
      "Choose how learners access this course and set any price tier details.",
  },
  {
    id: "automations",
    label: "Automations",
    heading: "Automations",
    description:
      "Configure enrollment welcome messages, check-ins, and completion notes.",
  },
  {
    id: "finalize",
    label: "Finalize",
    heading: "Finalize",
    description:
      "Review readiness across every section before adding the course to the catalog.",
  },
] as const;

export type LessonType = "lesson" | "practice" | "video" | "quiz";

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  lesson: "Lesson",
  practice: "Practice",
  video: "Video",
  quiz: "Quiz",
};

export interface CurriculumLesson {
  id: string;
  title: string;
  type: LessonType;
  durationMinutes: number;
}

export interface CurriculumSection {
  id: string;
  title: string;
  lessons: CurriculumLesson[];
}

export type PricingTier = "free" | "paid" | "license";

export type ReminderCadence = "3-days" | "weekly" | "section-complete";

export const REMINDER_CADENCE_LABELS: Record<ReminderCadence, string> = {
  "3-days": "After 3 days inactive",
  weekly: "Weekly summary",
  "section-complete": "After each section",
};

export interface CourseCreatorDraft {
  courseName: string;
  status: "draft";
  outcomes: string[];
  prerequisites: string[];
  targetAudience: string;
  sections: CurriculumSection[];
  pricingTier: PricingTier;
  priceUsd: string;
  accessNote: string;
  welcomeEnabled: boolean;
  welcomeMessage: string;
  reminderEnabled: boolean;
  reminderCadence: ReminderCadence;
  completionEnabled: boolean;
  completionMessage: string;
  automationsReviewed: boolean;
  updatedAt: string | null;
}

export interface CreatorCourseSummary {
  id: string;
  title: string;
  description: string;
  difficulty: string;
}

export const CREATOR_DRAFT_STORAGE_PREFIX = "automata:creator:draft:v1:";

export function createDraftId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptyDraft(courseName = ""): CourseCreatorDraft {
  return {
    courseName,
    status: "draft",
    outcomes: [""],
    prerequisites: [""],
    targetAudience: "",
    sections: [
      {
        id: "section-1",
        title: "Section 1: Foundations",
        lessons: [],
      },
    ],
    pricingTier: "free",
    priceUsd: "",
    accessNote: "",
    welcomeEnabled: true,
    welcomeMessage: "Welcome to the course. Start with Section 1 when you are ready.",
    reminderEnabled: false,
    reminderCadence: "weekly",
    completionEnabled: true,
    completionMessage: "You completed every lesson in this course.",
    automationsReviewed: false,
    updatedAt: null,
  };
}

export function getTotalDraftMinutes(draft: Pick<CourseCreatorDraft, "sections">): number {
  let total = 0;
  for (const section of draft.sections) {
    for (const lesson of section.lessons) {
      const minutes = Number.isFinite(lesson.durationMinutes)
        ? Math.max(0, Math.round(lesson.durationMinutes))
        : 0;
      total += minutes;
    }
  }
  return total;
}

export function getTotalLessonCount(draft: Pick<CourseCreatorDraft, "sections">): number {
  return draft.sections.reduce((count, section) => count + section.lessons.length, 0);
}

export function formatTotalTime(totalMinutes: number): string {
  const safeMinutes = Number.isFinite(totalMinutes)
    ? Math.max(0, Math.round(totalMinutes))
    : 0;

  if (safeMinutes < 60) {
    return `${safeMinutes} min`;
  }

  const hours = Math.floor(safeMinutes / 60);
  const remainder = safeMinutes % 60;

  if (remainder === 0) {
    return `${hours} hr`;
  }

  return `${hours} hr ${remainder} min`;
}

export function formatPricingSummary(
  draft: Pick<CourseCreatorDraft, "pricingTier" | "priceUsd">,
): string {
  if (draft.pricingTier === "free") {
    return "Free";
  }

  const numeric = Number.parseFloat(draft.priceUsd);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return draft.pricingTier === "license" ? "Seat license (unset)" : "Paid (unset)";
  }

  const formatted = `$${numeric.toFixed(numeric % 1 === 0 ? 0 : 2)}`;
  return draft.pricingTier === "license" ? `${formatted} / seat` : formatted;
}

export interface CreatorChecklistItem {
  id: CreatorTabId | "course-name";
  label: string;
  detail: string;
  done: boolean;
  tab: CreatorTabId;
}

export function getDraftChecklist(draft: CourseCreatorDraft): CreatorChecklistItem[] {
  const hasName = draft.courseName.trim().length > 0;
  const filledOutcomes = draft.outcomes.filter((item) => item.trim().length > 0).length;
  const hasAudience = draft.targetAudience.trim().length > 0;
  const learnersDone = filledOutcomes > 0 && hasAudience;

  const lessonCount = getTotalLessonCount(draft);
  const totalMinutes = getTotalDraftMinutes(draft);
  const curriculumDone = lessonCount > 0;

  const numericPrice = Number.parseFloat(draft.priceUsd);
  const pricingDone =
    draft.pricingTier === "free" || (Number.isFinite(numericPrice) && numericPrice > 0);

  const automationsDone = draft.automationsReviewed;

  return [
    {
      id: "course-name",
      label: "Course name set",
      detail: hasName ? draft.courseName.trim() : "Add a title in the top bar.",
      done: hasName,
      tab: "learners",
    },
    {
      id: "learners",
      label: "Intended learners defined",
      detail: learnersDone
        ? `${filledOutcomes} outcome${filledOutcomes === 1 ? "" : "s"} and audience notes added.`
        : "Add at least one learning outcome and target audience note.",
      done: learnersDone,
      tab: "learners",
    },
    {
      id: "curriculum",
      label: "Curriculum outlined",
      detail: curriculumDone
        ? `${draft.sections.length} section${draft.sections.length === 1 ? "" : "s"}, ${lessonCount} lesson${lessonCount === 1 ? "" : "s"} (${formatTotalTime(totalMinutes)}).`
        : "Add at least one lesson to establish course length.",
      done: curriculumDone,
      tab: "curriculum",
    },
    {
      id: "pricing",
      label: "Pricing selected",
      detail: formatPricingSummary(draft),
      done: pricingDone,
      tab: "pricing",
    },
    {
      id: "automations",
      label: "Automations reviewed",
      detail: automationsDone
        ? [
            draft.welcomeEnabled ? "Welcome" : null,
            draft.reminderEnabled ? "Check-in" : null,
            draft.completionEnabled ? "Completion" : null,
          ]
            .filter(Boolean)
            .join(", ") || "All automations disabled"
        : "Confirm your message preferences in Automations.",
      done: automationsDone,
      tab: "automations",
    },
  ];
}

export function getCreatorDraftStorageKey(scopeKey: string): string {
  return `${CREATOR_DRAFT_STORAGE_PREFIX}${scopeKey}`;
}

function isValidLessonType(value: unknown): value is LessonType {
  return value === "lesson" || value === "practice" || value === "video" || value === "quiz";
}

function isValidPricingTier(value: unknown): value is PricingTier {
  return value === "free" || value === "paid" || value === "license";
}

function isValidCadence(value: unknown): value is ReminderCadence {
  return value === "3-days" || value === "weekly" || value === "section-complete";
}

function normalizeStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback];
  const strings = value.filter((item): item is string => typeof item === "string");
  return strings.length > 0 ? strings : [...fallback];
}

function normalizeSections(value: unknown, fallback: CurriculumSection[]): CurriculumSection[] {
  if (!Array.isArray(value)) return fallback;
  const sections: CurriculumSection[] = [];
  for (let i = 0; i < value.length; i += 1) {
    const raw = value[i];
    if (typeof raw !== "object" || raw === null) continue;
    const record = raw as Record<string, unknown>;
    const rawLessons = Array.isArray(record.lessons) ? record.lessons : [];
    const lessons: CurriculumLesson[] = [];
    for (let j = 0; j < rawLessons.length; j += 1) {
      const lessonRaw = rawLessons[j];
      if (typeof lessonRaw !== "object" || lessonRaw === null) continue;
      const lessonRec = lessonRaw as Record<string, unknown>;
      const rawMinutes =
        typeof lessonRec.durationMinutes === "number"
          ? lessonRec.durationMinutes
          : Number(lessonRec.durationMinutes);
      lessons.push({
        id:
          typeof lessonRec.id === "string" && lessonRec.id.trim()
            ? lessonRec.id
            : `lesson-${i + 1}-${j + 1}`,
        title: typeof lessonRec.title === "string" ? lessonRec.title : "",
        type: isValidLessonType(lessonRec.type) ? lessonRec.type : "lesson",
        durationMinutes:
          Number.isFinite(rawMinutes) && rawMinutes >= 0
            ? Math.min(600, Math.round(rawMinutes))
            : 0,
      });
    }
    sections.push({
      id:
        typeof record.id === "string" && record.id.trim()
          ? record.id
          : `section-${i + 1}`,
      title: typeof record.title === "string" ? record.title : `Section ${i + 1}`,
      lessons,
    });
  }
  return sections.length > 0 ? sections : fallback;
}

export function loadCreatorDraft(
  scopeKey: string,
  fallbackCourseName = "",
  storage?: Pick<Storage, "getItem">,
): CourseCreatorDraft {
  const fallback = createEmptyDraft(fallbackCourseName);
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const raw = target?.getItem(getCreatorDraftStorageKey(scopeKey));
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return fallback;
    const rec = parsed as Record<string, unknown>;

    return {
      courseName:
        typeof rec.courseName === "string" ? rec.courseName : fallback.courseName,
      status: "draft",
      outcomes: normalizeStringArray(rec.outcomes, fallback.outcomes),
      prerequisites: normalizeStringArray(rec.prerequisites, fallback.prerequisites),
      targetAudience:
        typeof rec.targetAudience === "string"
          ? rec.targetAudience
          : fallback.targetAudience,
      sections: normalizeSections(rec.sections, fallback.sections),
      pricingTier: isValidPricingTier(rec.pricingTier)
        ? rec.pricingTier
        : fallback.pricingTier,
      priceUsd: typeof rec.priceUsd === "string" ? rec.priceUsd : fallback.priceUsd,
      accessNote: typeof rec.accessNote === "string" ? rec.accessNote : fallback.accessNote,
      welcomeEnabled:
        typeof rec.welcomeEnabled === "boolean"
          ? rec.welcomeEnabled
          : fallback.welcomeEnabled,
      welcomeMessage:
        typeof rec.welcomeMessage === "string"
          ? rec.welcomeMessage
          : fallback.welcomeMessage,
      reminderEnabled:
        typeof rec.reminderEnabled === "boolean"
          ? rec.reminderEnabled
          : fallback.reminderEnabled,
      reminderCadence: isValidCadence(rec.reminderCadence)
        ? rec.reminderCadence
        : fallback.reminderCadence,
      completionEnabled:
        typeof rec.completionEnabled === "boolean"
          ? rec.completionEnabled
          : fallback.completionEnabled,
      completionMessage:
        typeof rec.completionMessage === "string"
          ? rec.completionMessage
          : fallback.completionMessage,
      automationsReviewed:
        typeof rec.automationsReviewed === "boolean"
          ? rec.automationsReviewed
          : fallback.automationsReviewed,
      updatedAt: typeof rec.updatedAt === "string" ? rec.updatedAt : null,
    };
  } catch {
    return fallback;
  }
}

export function saveCreatorDraft(
  scopeKey: string,
  draft: CourseCreatorDraft,
  storage?: Pick<Storage, "setItem">,
): void {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    target?.setItem(getCreatorDraftStorageKey(scopeKey), JSON.stringify(draft));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}
