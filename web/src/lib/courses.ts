import { DEFAULT_SAVED_COURSE_IDS, type Course } from "@/data/courses";

export const SAVED_COURSES_STORAGE_KEY = "automata:courses:saved:v1";

export function filterCourses(courses: readonly Course[], query: string): Course[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...courses];
  }

  const tokens = normalized.split(/\s+/).filter(Boolean);

  return courses.filter((course) => {
    const haystack = [
      course.code,
      course.title,
      course.subtitle,
      course.instructor,
      course.subject,
      course.description,
      ...course.topics,
      ...course.keywords,
    ]
      .join(" ")
      .toLowerCase();

    return tokens.every((token) => haystack.includes(token));
  });
}

export function getMyLearningCourses(
  courses: readonly Course[],
  savedIds: ReadonlySet<string>,
  ma261SolvedCount = 0,
): Course[] {
  return courses.filter((course) => {
    if (savedIds.has(course.id)) return true;
    if (course.subject === "calculus" && course.status === "live" && ma261SolvedCount > 0) {
      return true;
    }
    return false;
  });
}

export function loadSavedCourseIds(
  storage?: Pick<Storage, "getItem">,
  fallbackIds: readonly string[] = DEFAULT_SAVED_COURSE_IDS,
): Set<string> {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    const raw = target?.getItem(SAVED_COURSES_STORAGE_KEY);
    if (raw === null || raw === undefined) {
      return new Set(fallbackIds);
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set(fallbackIds);
    }
    return new Set(parsed.filter((item): item is string => typeof item === "string"));
  } catch {
    return new Set(fallbackIds);
  }
}

export function saveSavedCourseIds(
  ids: ReadonlySet<string>,
  storage?: Pick<Storage, "setItem">,
): void {
  try {
    const target = storage ?? (typeof window !== "undefined" ? window.localStorage : undefined);
    target?.setItem(SAVED_COURSES_STORAGE_KEY, JSON.stringify([...ids]));
  } catch {
    // Ignore storage quota or private-mode errors cleanly.
  }
}
