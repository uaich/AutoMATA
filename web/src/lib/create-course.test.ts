import { describe, expect, it } from "vitest";
import {
  COURSE_DESCRIPTION_MAX_LENGTH,
  COURSE_NAME_MAX_LENGTH,
  MAX_THUMBNAIL_BYTES,
  getThumbnailExtension,
  mapCreatedCourseToCatalogCourse,
  matchesImageSignature,
  validateCreateCourseInput,
  validateThumbnailFile,
} from "./create-course";

describe("create course validation and mapping helpers", () => {
  it("validates course name, description, difficulty, and acknowledgement", () => {
    expect(
      validateCreateCourseInput({
        title: "   ",
        description: "Learn linear algebra.",
        difficulty: "beginner",
        acknowledgedTerms: true,
      }),
    ).toEqual({
      valid: false,
      field: "title",
      error: "Please enter a course name.",
      data: null,
    });

    expect(
      validateCreateCourseInput({
        title: "A".repeat(COURSE_NAME_MAX_LENGTH + 1),
        description: "Desc",
        difficulty: "beginner",
        acknowledgedTerms: true,
      }).field,
    ).toBe("title");

    expect(
      validateCreateCourseInput({
        title: "Linear Algebra",
        description: "   ",
        difficulty: "intermediate",
        acknowledgedTerms: true,
      }).field,
    ).toBe("description");

    expect(
      validateCreateCourseInput({
        title: "Linear Algebra",
        description: "B".repeat(COURSE_DESCRIPTION_MAX_LENGTH + 1),
        difficulty: "intermediate",
        acknowledgedTerms: true,
      }).field,
    ).toBe("description");

    expect(
      validateCreateCourseInput({
        title: "Linear Algebra",
        description: "Matrices and vector spaces.",
        difficulty: "expert",
        acknowledgedTerms: true,
      }).field,
    ).toBe("difficulty");

    expect(
      validateCreateCourseInput({
        title: "Linear Algebra",
        description: "Matrices and vector spaces.",
        difficulty: "advanced",
        acknowledgedTerms: false,
      }).field,
    ).toBe("acknowledgedTerms");

    expect(
      validateCreateCourseInput({
        title: "  Linear Algebra  ",
        description: "  Matrices, eigenvalues, and orthogonality.  ",
        difficulty: "Intermediate",
        acknowledgedTerms: "true",
      }),
    ).toEqual({
      valid: true,
      field: null,
      error: null,
      data: {
        title: "Linear Algebra",
        description: "Matrices, eigenvalues, and orthogonality.",
        difficulty: "intermediate",
        acknowledgedTerms: true,
      },
    });
  });

  it("validates thumbnail file type, size, extension mapping, and magic bytes", () => {
    expect(validateThumbnailFile(null)).toEqual({ valid: true, error: null });
    expect(validateThumbnailFile({ type: "image/png", size: 1024 })).toEqual({
      valid: true,
      error: null,
    });
    expect(validateThumbnailFile({ type: "image/svg+xml", size: 512 }).valid).toBe(false);
    expect(validateThumbnailFile({ type: "image/jpeg", size: 0 }).valid).toBe(false);
    expect(
      validateThumbnailFile({ type: "image/webp", size: MAX_THUMBNAIL_BYTES + 1 }).valid,
    ).toBe(false);

    expect(getThumbnailExtension("image/png")).toBe("png");
    expect(getThumbnailExtension("image/jpeg")).toBe("jpg");
    expect(getThumbnailExtension("image/webp")).toBe("webp");
    expect(getThumbnailExtension("image/gif")).toBeNull();

    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const jpgHeader = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
    const webpHeader = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    expect(matchesImageSignature(pngHeader, "image/png")).toBe(true);
    expect(matchesImageSignature(jpgHeader, "image/png")).toBe(false);
    expect(matchesImageSignature(jpgHeader, "image/jpeg")).toBe(true);
    expect(matchesImageSignature(webpHeader, "image/webp")).toBe(true);
    expect(matchesImageSignature(pngHeader, "image/webp")).toBe(false);
  });

  it("maps a persisted database course row into a dashboard Course item", () => {
    const course = mapCreatedCourseToCatalogCourse({
      id: "c9a12e88-0000-4000-8000-000000000001",
      creator_id: "user-1",
      creator_name: "Ada Lovelace",
      title: "Differential Equations",
      description: "First-order and second-order ODEs.",
      difficulty: "advanced",
      thumbnail_url: "https://example.supabase.co/storage/v1/object/public/course-thumbnails/a.png",
    });

    expect(course).toMatchObject({
      id: "c9a12e88-0000-4000-8000-000000000001",
      code: "ADVANCED",
      title: "Differential Equations",
      instructor: "Ada Lovelace",
      subject: "custom",
      previewKind: "custom",
      difficulty: "advanced",
      isUserCreated: true,
      thumbnailUrl:
        "https://example.supabase.co/storage/v1/object/public/course-thumbnails/a.png",
    });
  });
});
