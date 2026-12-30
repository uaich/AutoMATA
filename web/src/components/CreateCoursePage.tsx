"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { loadSavedCourseIds, saveSavedCourseIds } from "@/lib/courses";
import {
  ACKNOWLEDGEMENT_COPY,
  COURSE_DESCRIPTION_MAX_LENGTH,
  COURSE_DIFFICULTIES,
  COURSE_DIFFICULTY_LABELS,
  COURSE_NAME_MAX_LENGTH,
  validateCreateCourseInput,
  validateThumbnailFile,
  type CourseDifficulty,
  type CreateCourseField,
} from "@/lib/create-course";

interface FormError {
  field: CreateCourseField | null;
  message: string;
}

function ImageFrameIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-9 w-9 text-[#6F778D]"
    >
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <circle cx="9" cy="10" r="1.75" />
      <path d="m21 16-5.2-5.2L6 20" />
    </svg>
  );
}

interface CreateCoursePageProps {
  returnTo?: "/dashboard" | "/creator";
}

export function CreateCoursePage({ returnTo = "/dashboard" }: CreateCoursePageProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleRef = useRef<HTMLInputElement | null>(null);
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null);
  const difficultyGroupRef = useRef<HTMLFieldSetElement | null>(null);
  const ackRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [difficulty, setDifficulty] = useState<CourseDifficulty | "">("");
  const [acknowledgedTerms, setAcknowledgedTerms] = useState(false);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    return () => {
      if (thumbnailPreviewUrl) {
        URL.revokeObjectURL(thumbnailPreviewUrl);
      }
    };
  }, [thumbnailPreviewUrl]);

  function applyThumbnailFile(file: File | null) {
    if (!file) return;

    const validation = validateThumbnailFile(file);
    if (!validation.valid) {
      setError({
        field: "thumbnail",
        message: validation.error ?? "Invalid thumbnail image.",
      });
      return;
    }

    if (thumbnailPreviewUrl) {
      URL.revokeObjectURL(thumbnailPreviewUrl);
    }

    setThumbnailFile(file);
    setThumbnailPreviewUrl(URL.createObjectURL(file));
    if (error?.field === "thumbnail") {
      setError(null);
    }
  }

  function handleClearThumbnail() {
    if (thumbnailPreviewUrl) {
      URL.revokeObjectURL(thumbnailPreviewUrl);
    }
    setThumbnailFile(null);
    setThumbnailPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (error?.field === "thumbnail") {
      setError(null);
    }
  }

  function handleOpenPicker() {
    if (submitting) return;
    fileInputRef.current?.click();
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragActive(false);
    if (submitting) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    applyThumbnailFile(dropped);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const validation = validateCreateCourseInput({
      title,
      description,
      difficulty,
      acknowledgedTerms,
    });

    if (!validation.valid) {
      setError({
        field: validation.field,
        message: validation.error,
      });
      if (validation.field === "title") {
        titleRef.current?.focus();
      } else if (validation.field === "description") {
        descriptionRef.current?.focus();
      } else if (validation.field === "difficulty") {
        difficultyGroupRef.current?.querySelector<HTMLInputElement>("input")?.focus();
      } else if (validation.field === "acknowledgedTerms") {
        ackRef.current?.focus();
      }
      return;
    }

    if (thumbnailFile) {
      const thumbCheck = validateThumbnailFile(thumbnailFile);
      if (!thumbCheck.valid) {
        setError({
          field: "thumbnail",
          message: thumbCheck.error ?? "Invalid thumbnail image.",
        });
        return;
      }
    }

    setError(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("title", validation.data.title);
      formData.set("description", validation.data.description);
      formData.set("difficulty", validation.data.difficulty);
      formData.set("acknowledgedTerms", "true");
      if (thumbnailFile) {
        formData.set("thumbnail", thumbnailFile);
      }

      const response = await fetch("/api/courses", {
        method: "POST",
        body: formData,
      });

      const body = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        field?: CreateCourseField | null;
        course?: { id: string; title: string };
      } | null;

      if (!response.ok || !body?.course) {
        setError({
          field: body?.field ?? null,
          message: body?.error ?? "Could not create your course. Please try again.",
        });
        setSubmitting(false);
        return;
      }

      // Pin the newly created course into My learning automatically.
      const saved = loadSavedCourseIds();
      saved.add(body.course.id);
      saveSavedCourseIds(saved);

      const params = new URLSearchParams({ created: body.course.title });
      router.push(`${returnTo}?${params.toString()}`);
      router.refresh();
    } catch {
      setError({
        field: null,
        message: "Could not reach AutoMATA to create your course. Please try again.",
      });
      setSubmitting(false);
    }
  }

  const titleInvalid = error?.field === "title";
  const descriptionInvalid = error?.field === "description";
  const difficultyInvalid = error?.field === "difficulty";
  const ackInvalid = error?.field === "acknowledgedTerms";
  const thumbInvalid = error?.field === "thumbnail";

  return (
    <main className="font-landing min-h-svh w-full bg-[#090A0E] text-[#F5F1E8]">
      <div className="mx-auto w-full max-w-[1380px] px-5 pt-4 pb-16 sm:px-8 sm:pt-6 sm:pb-20 lg:px-10 lg:pb-24">
        {/* Top-left back arrow matching assets/designs/createcourse.png */}
        <header className="mb-6 flex min-h-[44px] items-center justify-between gap-4 sm:mb-8">
          <Link
            href={returnTo}
            aria-label={
              returnTo === "/creator"
                ? "Back to creator dashboard"
                : "Back to dashboard"
            }
            className="group -ml-2 inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-lg px-2 text-[#D1D5DB] transition-colors hover:text-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-5 w-5 transition-transform duration-150 group-hover:-translate-x-0.5"
            >
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
            <span className="text-sm font-medium sm:hidden">Back</span>
          </Link>

          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-xs font-semibold tracking-[0.2em] text-[#9DA3B2] uppercase transition-colors hover:text-[#F5F1E8]"
          >
            AUTOMATA
          </Link>
        </header>

        <h1 className="sr-only">Create a new course</h1>

        {/* Two-column layout matching assets/designs/createcourse.png */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-[minmax(320px,43%)_1fr] lg:gap-12 xl:gap-14"
        >
          {/* Left column: Large thumbnail upload panel with bottom divider & Upload Thumbnail bar */}
          <section aria-label="Course thumbnail" className="flex flex-col">
            <div
              onDragOver={(event) => {
                event.preventDefault();
                if (!dragActive) setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onDrop={handleDrop}
              className={`flex flex-1 flex-col overflow-hidden rounded-2xl transition-colors ${
                thumbInvalid
                  ? "bg-[#2B171A]"
                  : dragActive
                    ? "bg-[#1D2230]"
                    : "bg-[#13161E]"
              }`}
            >
              <input
                ref={fileInputRef}
                id="course-thumbnail-input"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  applyThumbnailFile(file);
                }}
              />

              <div className="relative flex min-h-[260px] flex-1 flex-col items-center justify-center sm:min-h-[340px] lg:min-h-[410px]">
                {thumbnailPreviewUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailPreviewUrl}
                      alt="Selected course thumbnail preview"
                      className="absolute inset-0 h-full w-full object-cover object-center"
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleClearThumbnail}
                      className="absolute top-3 right-3 inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border-0 bg-[#090A0E]/85 px-3.5 text-xs font-medium text-[#F5F1E8] transition-colors hover:bg-[#090A0E] disabled:opacity-60"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleOpenPicker}
                    className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-3 px-6 py-10 text-center transition-colors hover:bg-[#191D28] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <ImageFrameIcon />
                    <div className="space-y-1">
                      <p className="text-[15px] font-medium text-[#D1D5DB]">
                        Drop an image here or choose a file
                      </p>
                      <p className="text-xs text-[#8E96AB]">
                        PNG, JPEG, or WebP · Max 5 MB
                      </p>
                    </div>
                  </button>
                )}
              </div>

              <div aria-hidden="true" className="h-px w-full bg-[#2A2F3F]" />

              <button
                type="button"
                disabled={submitting}
                onClick={handleOpenPicker}
                className="flex h-[56px] w-full shrink-0 cursor-pointer items-center justify-center border-0 bg-[#171A22] px-4 text-[15px] font-medium text-[#F5F1E8] transition-colors hover:bg-[#222736] active:bg-[#2A3042] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {thumbnailFile ? `Change Thumbnail (${thumbnailFile.name})` : "Upload Thumbnail"}
              </button>
            </div>

            {thumbInvalid && error?.message && (
              <p role="alert" className="mt-2.5 px-1 text-[13px] text-[#F3B4B4]">
                {error.message}
              </p>
            )}
          </section>

          {/* Right column: Course Name, Description, Difficulty, Acknowledgement, Create Course */}
          <section
            aria-label="Course details"
            className="flex flex-col justify-center gap-6"
          >
            <div>
              <label htmlFor="course-name" className="sr-only">
                Course Name
              </label>
              <input
                ref={titleRef}
                id="course-name"
                name="title"
                type="text"
                maxLength={COURSE_NAME_MAX_LENGTH}
                value={title}
                disabled={submitting}
                aria-invalid={titleInvalid || undefined}
                aria-describedby={titleInvalid ? "create-course-error" : undefined}
                onChange={(event) => {
                  setTitle(event.target.value);
                  if (error?.field === "title") setError(null);
                }}
                placeholder="Course Name"
                className={`automata-input block h-[56px] w-full rounded-xl border-0 px-5 text-[16px] text-[#F5F1E8] placeholder:text-[#9DA3B2] transition-colors focus:outline-none disabled:opacity-60 ${
                  titleInvalid
                    ? "bg-[#2B171A] focus:bg-[#341C20]"
                    : "bg-[#171A22] hover:bg-[#1D202A] focus:bg-[#232734]"
                }`}
              />
            </div>

            <div>
              <label htmlFor="course-description" className="sr-only">
                Description
              </label>
              <textarea
                ref={descriptionRef}
                id="course-description"
                name="description"
                rows={4}
                maxLength={COURSE_DESCRIPTION_MAX_LENGTH}
                value={description}
                disabled={submitting}
                aria-invalid={descriptionInvalid || undefined}
                aria-describedby={
                  descriptionInvalid ? "create-course-error" : undefined
                }
                onChange={(event) => {
                  setDescription(event.target.value);
                  if (error?.field === "description") setError(null);
                }}
                placeholder="Description"
                className={`automata-input block min-h-[124px] w-full resize-y rounded-xl border-0 px-5 py-4 text-[15px] leading-[1.68] text-[#F5F1E8] placeholder:text-[#9DA3B2] transition-colors focus:outline-none disabled:opacity-60 ${
                  descriptionInvalid
                    ? "bg-[#2B171A] focus:bg-[#341C20]"
                    : "bg-[#171A22] hover:bg-[#1D202A] focus:bg-[#232734]"
                }`}
              />
              {description.length > 0 && (
                <p className="mt-1.5 text-right font-mono text-xs text-[#8E96AB]">
                  {description.trim().length} / {COURSE_DESCRIPTION_MAX_LENGTH}
                </p>
              )}
            </div>

            <fieldset
              ref={difficultyGroupRef}
              aria-invalid={difficultyInvalid || undefined}
              className="m-0 border-0 p-0"
            >
              <legend className="sr-only">
                Difficulty level: Beginner, Intermediate, or Advanced
              </legend>
              <div
                className={`grid grid-cols-3 gap-1.5 rounded-xl p-1.5 transition-colors ${
                  difficultyInvalid ? "bg-[#2B171A]" : "bg-[#171A22]"
                }`}
              >
                {COURSE_DIFFICULTIES.map((level) => {
                  const selected = difficulty === level;
                  return (
                    <label
                      key={level}
                      className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg px-2 text-center text-[14px] font-medium transition-colors sm:text-[15px] ${
                        selected
                          ? "bg-[#D8DBE0] text-[#090A0E] hover:bg-[#BEC3CC]"
                          : "text-[#B8BECB] hover:bg-[#222736] hover:text-[#F5F1E8]"
                      } ${submitting ? "cursor-not-allowed opacity-60" : ""}`}
                    >
                      <input
                        type="radio"
                        name="difficulty"
                        value={level}
                        checked={selected}
                        disabled={submitting}
                        onChange={() => {
                          setDifficulty(level);
                          if (error?.field === "difficulty") setError(null);
                        }}
                        className="sr-only"
                      />
                      <span>{COURSE_DIFFICULTY_LABELS[level]}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            {/* Acknowledgement checkbox matching assets/designs/createcourse.png */}
            <label
              htmlFor="course-acknowledgement"
              className={`group flex min-h-[48px] cursor-pointer items-start gap-4 rounded-xl px-1 py-2 transition-colors ${
                submitting ? "cursor-not-allowed opacity-60" : ""
              }`}
            >
              <span className="relative mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
                <input
                  ref={ackRef}
                  id="course-acknowledgement"
                  name="acknowledgedTerms"
                  type="checkbox"
                  checked={acknowledgedTerms}
                  disabled={submitting}
                  aria-invalid={ackInvalid || undefined}
                  aria-describedby={ackInvalid ? "create-course-error" : undefined}
                  onChange={(event) => {
                    setAcknowledgedTerms(event.target.checked);
                    if (error?.field === "acknowledgedTerms") setError(null);
                  }}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`flex h-6 w-6 items-center justify-center rounded-md transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#DFC278] ${
                    acknowledgedTerms
                      ? "bg-[#D8DBE0] text-[#090A0E]"
                      : ackInvalid
                        ? "bg-[#2B171A] text-transparent"
                        : "bg-[#171A22] text-transparent group-hover:bg-[#222736]"
                  }`}
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-3.5 w-3.5"
                  >
                    <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                  </svg>
                </span>
              </span>
              <span className="text-[15px] leading-[1.6] text-[#D1D5DB]">
                {ACKNOWLEDGEMENT_COPY}
              </span>
            </label>

            {error && !thumbInvalid && (
              <div
                id="create-course-error"
                role="alert"
                className="rounded-xl bg-[#2B171A] px-4 py-3 text-[13px] leading-[1.6] text-[#F3B4B4]"
              >
                {error.message}
              </div>
            )}

            <div className="pt-2 sm:flex sm:justify-center">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-[52px] w-full cursor-pointer items-center justify-center rounded-xl border-0 bg-[#D8DBE0] px-10 text-[15px] font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD] disabled:cursor-not-allowed disabled:opacity-60 sm:w-[74%]"
              >
                {submitting ? "Creating Course..." : "Create Course"}
              </button>
            </div>
          </section>
        </form>
      </div>
    </main>
  );
}
