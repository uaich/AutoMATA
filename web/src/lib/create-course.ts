import type { Course } from "@/data/courses";

export const COURSE_DIFFICULTIES = [
  "beginner",
  "intermediate",
  "advanced",
] as const;

export type CourseDifficulty = (typeof COURSE_DIFFICULTIES)[number];

export const COURSE_DIFFICULTY_LABELS: Record<CourseDifficulty, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const COURSE_NAME_MAX_LENGTH = 120;
export const COURSE_DESCRIPTION_MAX_LENGTH = 2000;
export const MAX_THUMBNAIL_BYTES = 5 * 1024 * 1024;
export const COURSE_THUMBNAILS_BUCKET = "course-thumbnails";

export const ALLOWED_THUMBNAIL_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type AllowedThumbnailMimeType = (typeof ALLOWED_THUMBNAIL_TYPES)[number];

export const ACKNOWLEDGEMENT_COPY =
  "I acknowledge that I have full freedom of speech rights and can say whatever I want.";

export type CreateCourseField =
  | "title"
  | "description"
  | "difficulty"
  | "acknowledgedTerms"
  | "thumbnail";

export interface ValidatedCreateCourseData {
  title: string;
  description: string;
  difficulty: CourseDifficulty;
  acknowledgedTerms: true;
}

export type CreateCourseValidationResult =
  | {
      valid: true;
      field: null;
      error: null;
      data: ValidatedCreateCourseData;
    }
  | {
      valid: false;
      field: CreateCourseField;
      error: string;
      data: null;
    };

export interface ThumbnailValidationResult {
  valid: boolean;
  error: string | null;
}

export interface CreatedCourseRecord {
  id: string;
  creator_id: string;
  creator_name: string;
  title: string;
  description: string;
  difficulty: string;
  thumbnail_path?: string | null;
  thumbnail_url?: string | null;
  created_at?: string;
}

const EXTENSION_BY_MIME: Record<AllowedThumbnailMimeType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function isAllowedThumbnailMimeType(
  mimeType: string,
): mimeType is AllowedThumbnailMimeType {
  return (ALLOWED_THUMBNAIL_TYPES as readonly string[]).includes(mimeType);
}

export function getThumbnailExtension(mimeType: string): string | null {
  if (!isAllowedThumbnailMimeType(mimeType)) {
    return null;
  }
  return EXTENSION_BY_MIME[mimeType];
}

export function validateThumbnailFile(
  file: Pick<File, "type" | "size"> | null | undefined,
): ThumbnailValidationResult {
  if (!file) {
    return { valid: true, error: null };
  }

  if (!isAllowedThumbnailMimeType(file.type)) {
    return {
      valid: false,
      error: "Thumbnail must be a PNG, JPEG, or WebP image.",
    };
  }

  if (file.size <= 0) {
    return {
      valid: false,
      error: "Thumbnail file appears to be empty.",
    };
  }

  if (file.size > MAX_THUMBNAIL_BYTES) {
    return {
      valid: false,
      error: "Thumbnail must be 5 MB or smaller.",
    };
  }

  return { valid: true, error: null };
}

/**
 * Verifies the uploaded image bytes match the declared MIME type signature.
 */
export function matchesImageSignature(
  bytes: Uint8Array,
  mimeType: AllowedThumbnailMimeType,
): boolean {
  if (mimeType === "image/png") {
    return (
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }

  if (mimeType === "image/jpeg") {
    return (
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff
    );
  }

  // WebP: "RIFF" at offset 0..3 and "WEBP" at offset 8..11.
  return (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  );
}

export function isCourseDifficulty(value: unknown): value is CourseDifficulty {
  return (
    typeof value === "string" &&
    (COURSE_DIFFICULTIES as readonly string[]).includes(value)
  );
}

export function validateCreateCourseInput(
  rawInput: unknown,
): CreateCourseValidationResult {
  const record =
    typeof rawInput === "object" && rawInput !== null
      ? (rawInput as Record<string, unknown>)
      : {};

  const rawTitle = record.title;
  if (typeof rawTitle !== "string" || !rawTitle.trim()) {
    return {
      valid: false,
      field: "title",
      error: "Please enter a course name.",
      data: null,
    };
  }
  const title = rawTitle.trim();
  if (title.length > COURSE_NAME_MAX_LENGTH) {
    return {
      valid: false,
      field: "title",
      error: `Course name must be ${COURSE_NAME_MAX_LENGTH} characters or fewer.`,
      data: null,
    };
  }

  const rawDescription = record.description;
  if (typeof rawDescription !== "string" || !rawDescription.trim()) {
    return {
      valid: false,
      field: "description",
      error: "Please enter a course description.",
      data: null,
    };
  }
  const description = rawDescription.trim();
  if (description.length > COURSE_DESCRIPTION_MAX_LENGTH) {
    return {
      valid: false,
      field: "description",
      error: `Description must be ${COURSE_DESCRIPTION_MAX_LENGTH} characters or fewer.`,
      data: null,
    };
  }

  const normalizedDifficulty =
    typeof record.difficulty === "string"
      ? record.difficulty.trim().toLowerCase()
      : "";
  if (!isCourseDifficulty(normalizedDifficulty)) {
    return {
      valid: false,
      field: "difficulty",
      error: "Please choose Beginner, Intermediate, or Advanced.",
      data: null,
    };
  }

  const rawAck = record.acknowledgedTerms;
  const acknowledged =
    rawAck === true || rawAck === "true" || rawAck === "on" || rawAck === "1";
  if (!acknowledged) {
    return {
      valid: false,
      field: "acknowledgedTerms",
      error: "Please check the acknowledgement box before creating your course.",
      data: null,
    };
  }

  return {
    valid: true,
    field: null,
    error: null,
    data: {
      title,
      description,
      difficulty: normalizedDifficulty,
      acknowledgedTerms: true,
    },
  };
}

export function mapCreatedCourseToCatalogCourse(
  record: CreatedCourseRecord,
): Course {
  const difficulty: CourseDifficulty = isCourseDifficulty(record.difficulty)
    ? record.difficulty
    : "beginner";
  const difficultyLabel = COURSE_DIFFICULTY_LABELS[difficulty];

  return {
    id: record.id,
    code: difficultyLabel.toUpperCase(),
    title: record.title,
    subtitle: `${difficultyLabel} · Community course`,
    instructor: record.creator_name || "AutoMATA Creator",
    subject: "custom",
    status: "coming-soon",
    href: null,
    previewKind: "custom",
    thumbnailUrl: record.thumbnail_url ?? null,
    difficulty,
    isUserCreated: true,
    description: record.description,
    topics: [`${difficultyLabel} Level`, "Creator Authored"],
    keywords: [
      record.title.toLowerCase(),
      record.description.toLowerCase(),
      difficulty,
      "custom",
      "community",
    ],
  };
}
