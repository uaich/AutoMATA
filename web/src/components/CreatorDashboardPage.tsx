"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { clearGuestSession } from "@/lib/auth";
import { type CreatorCourseSummary } from "@/lib/course-creator";
import {
  COURSE_DIFFICULTY_LABELS,
  isCourseDifficulty,
} from "@/lib/create-course";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { CourseThumbnail } from "./CourseThumbnail";

export interface CreatorDashboardCourse extends CreatorCourseSummary {
  thumbnailUrl?: string | null;
  createdAt?: string | null;
}

interface CreatorDashboardPageProps {
  courses: CreatorDashboardCourse[];
}

function SearchIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[18px] w-[18px] shrink-0 text-[#8E96AB]"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.8-3.8" />
    </svg>
  );
}

function DraftIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-3.5 w-3.5 shrink-0 text-[#A7A093]"
    >
      <path d="M11.5 2.5a1.4 1.4 0 0 1 2 2L5.7 12.3l-3 .7.7-3 8.1-7.5Z" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className="h-4 w-4 shrink-0"
    >
      <path d="M8 3.25v9.5M3.25 8h9.5" />
    </svg>
  );
}

export function CreatorDashboardPage({ courses }: CreatorDashboardPageProps) {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const [createdBannerTitle, setCreatedBannerTitle] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const createdParam = params.get("created")?.trim();
    if (createdParam) {
      setCreatedBannerTitle(createdParam);
    }
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        document.activeElement === searchInputRef.current
      ) {
        if (query) {
          setQuery("");
        } else {
          searchInputRef.current?.blur();
        }
        return;
      }

      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [query]);

  const visibleCourses = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return courses;
    const tokens = normalized.split(/\s+/).filter(Boolean);
    return courses.filter((course) => {
      const haystack = `${course.title} ${course.description} ${course.difficulty}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [courses, query]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const supabase = getBrowserSupabaseClient();
      clearGuestSession();
      if (supabase) {
        await supabase.auth.signOut();
      }
      router.push("/signin");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="min-h-svh bg-[#0B0C0F] text-[#F5F1E8]">
      <div className="mx-auto w-full max-w-[1380px] px-5 pt-4 pb-16 sm:px-8 sm:pt-6 sm:pb-20 lg:px-10 lg:pb-24">
        {/* Top bar with Student switch link matching assets/designs/creatordashboard.png */}
        <header className="flex min-h-[44px] items-center justify-between gap-4 pb-6 sm:pb-9">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-xs font-semibold tracking-[0.2em] text-[#9DA3B2] uppercase transition-colors hover:text-[#F5F1E8]"
          >
            AUTOMATA
          </Link>

          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/dashboard"
              className="ui-button ui-button-secondary h-11 min-h-11 rounded-lg px-4 text-sm font-medium sm:px-5"
            >
              Student
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap text-xs font-medium text-[#D1D5DB] transition-colors hover:text-white disabled:opacity-60 sm:text-sm"
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </header>

        {/* Search your courses + Add course row */}
        <section
          aria-label="Search and add courses"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
        >
          <div className="flex h-11 min-h-11 w-full shrink-0 items-center gap-3 rounded-lg border border-[#292A2E] bg-[#101114] px-3 sm:max-w-[420px] sm:flex-1 lg:max-w-[480px]">
            <SearchIcon />
            <label htmlFor="creator-dashboard-search" className="sr-only">
              Search your courses
            </label>
            <input
              ref={searchInputRef}
              id="creator-dashboard-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your courses"
              className="automata-input h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-[15px] text-[#F3F4F6] placeholder:text-[#85868B] focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="-mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#9DA3B2] transition-colors hover:text-[#F5F1E8]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-4 w-4"
                >
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>

          <Link
            href="/courses/create?from=creator"
            className="ui-button ui-button-primary h-11 min-h-11 w-full shrink-0 rounded-lg px-5 text-sm font-semibold sm:w-auto"
          >
            <PlusIcon />
            <span>Add course</span>
          </Link>
        </section>

        {createdBannerTitle && (
          <div
            role="status"
            className="mt-6 flex items-center justify-between gap-4 rounded-xl bg-[#12261E] px-4 py-3 text-sm text-emerald-300"
          >
            <p className="min-w-0">
              Added{" "}
              <span className="font-semibold text-[#F5F1E8]">
                &ldquo;{createdBannerTitle}&rdquo;
              </span>{" "}
              to your courses.
            </p>
            <button
              type="button"
              onClick={() => {
                setCreatedBannerTitle(null);
                router.replace("/creator");
              }}
              aria-label="Dismiss notification"
              className="-my-1 -mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-emerald-300 transition-colors hover:text-white"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )}

        {/* Creator courses grid */}
        <main className="mt-8 sm:mt-10">
          <div className="mb-6 flex items-baseline gap-3 border-b border-[#292A2E]/70 pb-3">
            <h1 className="text-lg font-semibold tracking-tight text-[#F1F1EF]">
              Your courses
            </h1>
            <span className="text-xs font-normal text-[#8E96AB]">
              {visibleCourses.length}{" "}
              {visibleCourses.length === 1 ? "course" : "courses"}
            </span>
          </div>

          {visibleCourses.length > 0 ? (
            <div
              aria-label="Your authored courses"
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {visibleCourses.map((course) => {
                const difficultyLabel = isCourseDifficulty(course.difficulty)
                  ? COURSE_DIFFICULTY_LABELS[course.difficulty]
                  : "Beginner";

                return (
                  <article
                    key={course.id}
                    className="group flex flex-col overflow-hidden rounded-xl bg-[#121316] transition-colors hover:bg-[#17181B]"
                  >
                    <Link
                      href={`/creator/studio?course=${encodeURIComponent(course.id)}`}
                      className="flex flex-1 flex-col focus-visible:outline-offset-[-2px]"
                    >
                      <CourseThumbnail
                        previewKind="custom"
                        code={difficultyLabel.toUpperCase()}
                        statusLabel="Draft"
                        isLive={false}
                        thumbnailUrl={course.thumbnailUrl}
                        title={course.title}
                      />
                      <div className="flex flex-1 flex-col px-5 pt-4 pb-5">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-normal text-[#9DA3B2]">
                          <span className="inline-flex items-center gap-1.5 text-[#A7A093]">
                            <DraftIcon />
                            <span>Draft</span>
                          </span>
                          <span>{difficultyLabel}</span>
                        </div>
                        <h2 className="mt-2 text-[18px] leading-[1.25] font-semibold tracking-[-0.015em] text-[#F5F1E8]">
                          {course.title}
                        </h2>
                        {course.description && (
                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-[1.55] text-[#9DA3B2]">
                            {course.description}
                          </p>
                        )}
                      </div>
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl bg-[#121316] px-6 py-14 sm:px-10">
              <h2 className="text-xl leading-[1.25] font-semibold text-[#F5F1E8]">
                {query.trim() ? "No matching courses" : "No courses yet"}
              </h2>
              <p className="mt-2 max-w-md text-[15px] leading-[1.65] text-[#9DA3B2]">
                {query.trim()
                  ? "Try a different title, topic, or difficulty level."
                  : "Add your first course to plan its intended learners, curriculum, pricing, and automations."}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {query.trim() ? (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="ui-button ui-button-secondary h-11 min-h-11 rounded-lg px-5 text-sm"
                  >
                    Clear search
                  </button>
                ) : (
                  <>
                    <Link
                      href="/courses/create?from=creator"
                      className="ui-button ui-button-primary h-11 min-h-11 rounded-lg px-5 text-sm font-semibold"
                    >
                      <PlusIcon />
                      <span>Add course</span>
                    </Link>
                    <Link
                      href="/creator/studio"
                      className="ui-button ui-button-secondary h-11 min-h-11 rounded-lg px-5 text-sm"
                    >
                      Open blank draft
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
