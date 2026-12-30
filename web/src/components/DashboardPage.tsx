"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { COURSES, type Course } from "@/data/courses";
import { clearGuestSession } from "@/lib/auth";
import {
  filterCourses,
  getMyLearningCourses,
  loadSavedCourseIds,
  saveSavedCourseIds,
} from "@/lib/courses";
import { loadSolvedIds } from "@/lib/grader";
import { getFirstName } from "@/lib/onboarding";
import { getBrowserSupabaseClient } from "@/lib/supabase/client";
import { CourseThumbnail } from "./CourseThumbnail";

interface DashboardPageProps {
  userFullName?: string;
  userEmail?: string;
  totalMa261Problems: number;
  createdCourses?: Course[];
}

type DashboardView = "all" | "my-learning" | "ideas-lab";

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

function BookmarkIcon({ saved }: { saved: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill={saved ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-[16px] w-[16px]"
    >
      <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5v16l-6-3.75L6 20.5v-16Z" />
    </svg>
  );
}

function StatusDotIcon({ live }: { live: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="currentColor"
      className={`h-2 w-2 shrink-0 ${live ? "text-[#DFC278]" : "text-[#6F778D]"}`}
    >
      <circle cx="6" cy="6" r="4" />
    </svg>
  );
}

export function DashboardPage({
  userFullName,
  userEmail,
  totalMa261Problems,
  createdCourses = [],
}: DashboardPageProps) {
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [view, setView] = useState<DashboardView>("all");
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [solvedCount, setSolvedCount] = useState(0);
  const [hydrated, setHydrated] = useState(false);
  const [previewCourse, setPreviewCourse] = useState<Course | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [createdBannerTitle, setCreatedBannerTitle] = useState<string | null>(null);

  useEffect(() => {
    setSavedIds(loadSavedCourseIds());
    setSolvedCount(loadSolvedIds().size);
    const params = new URLSearchParams(window.location.search);
    const createdParam = params.get("created")?.trim();
    if (createdParam) {
      setCreatedBannerTitle(createdParam);
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) {
      saveSavedCourseIds(savedIds);
    }
  }, [hydrated, savedIds]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (previewCourse) {
          setPreviewCourse(null);
          return;
        }
        if (document.activeElement === searchInputRef.current) {
          if (query) {
            setQuery("");
          } else {
            searchInputRef.current?.blur();
          }
        }
        return;
      }

      if (
        event.key === "/" &&
        !previewCourse &&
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
  }, [previewCourse, query]);

  const allCourses = useMemo(
    () => [...createdCourses, ...COURSES],
    [createdCourses],
  );

  const myLearningCourses = useMemo(
    () => getMyLearningCourses(allCourses, savedIds, solvedCount),
    [allCourses, savedIds, solvedCount],
  );

  const visibleCourses = useMemo(() => {
    const base = view === "my-learning" ? myLearningCourses : allCourses;
    return filterCourses(base, query);
  }, [view, myLearningCourses, allCourses, query]);

  const firstName = getFirstName(userFullName);
  const displayIdentity = firstName || userEmail || "";

  function toggleSavedCourse(courseId: string) {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) {
        next.delete(courseId);
      } else {
        next.add(courseId);
      }
      return next;
    });
  }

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

  const showingMyLearning = view === "my-learning";
  const showingIdeasLab = view === "ideas-lab";
  const greetingText = firstName
    ? `Hi, ${firstName}`
    : displayIdentity
      ? `Hi, ${displayIdentity}`
      : "";

  return (
    <div className="min-h-svh bg-[#0B0C0F] text-[#F5F1E8]">
      <div className="mx-auto w-full max-w-[1380px] px-5 pt-4 pb-16 sm:px-8 sm:pt-6 sm:pb-20 lg:px-10 lg:pb-24">
        {/* Quiet utility bar preserving navigation to / and Sign out */}
        <header className="flex min-h-[44px] items-center justify-between gap-4 pb-5 sm:pb-7">
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center text-xs font-semibold tracking-[0.2em] text-[#9DA3B2] uppercase transition-colors hover:text-[#F5F1E8]"
          >
            AUTOMATA
          </Link>

          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap text-xs font-medium text-[#D1D5DB] transition-colors hover:text-white disabled:opacity-60 sm:text-sm"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </header>

        {/* Shortened searchbar with Ideas Lab, Creator, and My learning controls */}
        <section
          aria-label="Course search and workspace navigation"
          className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-5"
        >
          <div className="flex h-11 min-h-11 w-full shrink-0 items-center gap-3 rounded-lg border border-[#292A2E] bg-[#101114] px-3 md:max-w-[300px] md:flex-1 lg:max-w-[420px] xl:max-w-[480px]">
            <SearchIcon />
            <label htmlFor="dashboard-search" className="sr-only">
              Search courses
            </label>
            <input
              ref={searchInputRef}
              id="dashboard-search"
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (view === "ideas-lab" && event.target.value.trim()) {
                  setView("all");
                }
              }}
              placeholder="What do you want?"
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

          <nav
            aria-label="Dashboard tabs"
            className="flex w-full shrink-0 items-center gap-2 md:w-auto lg:gap-2.5"
          >
            <button
              type="button"
              aria-pressed={showingIdeasLab}
              onClick={() =>
                setView((prev) => (prev === "ideas-lab" ? "all" : "ideas-lab"))
              }
              className={`ui-button h-11 min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 text-[13px] sm:px-5 sm:text-[14px] md:flex-none md:min-w-[116px] ${
                showingIdeasLab ? "ui-button-primary" : "ui-button-secondary"
              }`}
            >
              Ideas Lab
            </button>

            <Link
              href="/creator"
              className="ui-button ui-button-secondary h-11 min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 text-[13px] sm:px-5 sm:text-[14px] md:flex-none md:min-w-[104px]"
            >
              Creator
            </Link>

            <button
              type="button"
              aria-pressed={showingMyLearning}
              onClick={() =>
                setView((prev) => (prev === "my-learning" ? "all" : "my-learning"))
              }
              className={`ui-button h-11 min-h-11 flex-1 whitespace-nowrap rounded-lg px-2.5 text-[13px] sm:px-5 sm:text-[14px] md:flex-none md:min-w-[132px] ${
                showingMyLearning ? "ui-button-primary" : "ui-button-secondary"
              }`}
            >
              My learning
            </button>
          </nav>
        </section>

        {/* Larger greeting positioned directly below the searchbar */}
        {greetingText && (
          <div className="mt-7 sm:mt-9">
            <h1
              className={`font-semibold text-[#F5F1E8] ${
                firstName
                  ? "text-[30px] leading-[1.15] tracking-[-0.025em] sm:text-[36px] lg:text-[42px]"
                  : "break-all text-[22px] leading-[1.2] tracking-[-0.015em] sm:text-[26px]"
              }`}
            >
              {greetingText}
            </h1>
          </div>
        )}

        {createdBannerTitle && (
          <div
            role="status"
            className="mt-5 flex items-center justify-between gap-4 rounded-xl bg-[#12261E] px-4 py-3 text-sm text-emerald-300"
          >
            <p className="min-w-0">
              Created <span className="font-semibold text-[#F5F1E8]">&ldquo;{createdBannerTitle}&rdquo;</span>{" "}
              and added it to your dashboard.
            </p>
            <button
              type="button"
              onClick={() => {
                setCreatedBannerTitle(null);
                router.replace("/dashboard");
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

        {/* Active view indicator when filtering or inside My learning */}
        {(showingMyLearning || query.trim()) && (
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#9DA3B2]">
            <p>
              {showingMyLearning ? "My learning" : "Search results"}
              {query.trim() ? (
                <>
                  {" "}
                  for <span className="text-[#F5F1E8]">&ldquo;{query.trim()}&rdquo;</span>
                </>
              ) : null}
              <span className="ml-3 text-[#7D8496]">
                {visibleCourses.length}{" "}
                {visibleCourses.length === 1 ? "course" : "courses"}
              </span>
            </p>
            <button
              type="button"
              onClick={() => {
                setView("all");
                setQuery("");
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center font-medium text-[#D8DBE0] underline decoration-[#9DA3B2]/60 underline-offset-4 transition-colors hover:text-white"
            >
              Show all courses
            </button>
          </div>
        )}

        {/* Course catalog or Ideas Lab view */}
        <main className={showingMyLearning || query.trim() ? "mt-5" : "mt-8 sm:mt-10"}>
          {showingIdeasLab ? (
            <section
              aria-labelledby="ideas-lab-heading"
              className="rounded-xl bg-[#121316] px-6 py-12 sm:px-10 sm:py-14"
            >
              <h2
                id="ideas-lab-heading"
                className="text-2xl leading-[1.2] font-semibold tracking-[-0.02em] text-[#F5F1E8] sm:text-3xl"
              >
                Ideas Lab
              </h2>
              <p className="mt-3 max-w-xl text-[15px] leading-[1.68] text-[#9DA3B2]">
                Sketch course concepts and problem ideas here, or jump directly into Creator to outline intended learners, curriculum, pricing, and automations.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href="/creator"
                  className="ui-button ui-button-primary h-11 min-h-11 rounded-lg px-5 text-sm font-semibold"
                >
                  Open Creator
                </Link>
                <button
                  type="button"
                  onClick={() => setView("all")}
                  className="ui-button ui-button-secondary h-11 min-h-11 rounded-lg px-5 text-sm"
                >
                  Show all courses
                </button>
              </div>
            </section>
          ) : (
            <>
              {!showingMyLearning && !query.trim() && (
                <div className="mb-6 flex items-baseline gap-3 border-b border-[#292A2E]/70 pb-3">
                  {greetingText ? (
                    <h2 className="text-lg font-semibold tracking-tight text-[#F1F1EF]">
                      Course catalog
                    </h2>
                  ) : (
                    <h1 className="text-lg font-semibold tracking-tight text-[#F1F1EF]">
                      Course catalog
                    </h1>
                  )}
                  <span className="text-xs font-normal text-[#8E96AB]">
                    {visibleCourses.length} courses
                  </span>
                </div>
              )}
              {visibleCourses.length > 0 ? (
            <div
              aria-label="Course catalog"
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4 lg:gap-7"
            >
              {visibleCourses.map((course) => {
                const isLive = course.status === "live" && course.href !== null;
                const isSaved = savedIds.has(course.id);
                const statusLabel = isLive
                  ? hydrated
                    ? `${solvedCount}/${totalMa261Problems} solved`
                    : "Live"
                  : "Coming soon";

                return (
                  <article
                    key={course.id}
                    className="group flex flex-col overflow-hidden rounded-xl bg-[#121316] transition-colors hover:bg-[#17181B]"
                  >
                    {isLive && course.href ? (
                      <Link
                        href={course.href}
                        className="flex flex-1 flex-col focus-visible:outline-offset-[-2px]"
                      >
                        <CourseThumbnail
                          previewKind={course.previewKind}
                          code={course.code}
                          statusLabel={statusLabel}
                          isLive
                          thumbnailUrl={course.thumbnailUrl}
                          title={course.title}
                        />
                        <div className="flex flex-1 flex-col px-4 pt-4 pb-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-normal text-[#8E96AB]">
                            <span className="font-mono text-[#9DA3B2]">{course.code}</span>
                            <span className="inline-flex items-center gap-1.5 text-[#C6B486]">
                              <StatusDotIcon live />
                              <span>{statusLabel}</span>
                            </span>
                          </div>
                          <h2 className="mt-1.5 text-[18px] leading-[1.25] font-semibold tracking-[-0.015em] text-[#F5F1E8] lg:text-[15.5px] xl:text-[18px]">
                            {course.title}
                          </h2>
                          <p className="mt-1 text-[13px] leading-[1.5] text-[#9DA3B2]">
                            {course.instructor}
                          </p>
                        </div>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPreviewCourse(course)}
                        className="flex flex-1 cursor-pointer flex-col text-left focus-visible:outline-offset-[-2px]"
                      >
                        <CourseThumbnail
                          previewKind={course.previewKind}
                          code={course.code}
                          statusLabel={statusLabel}
                          isLive={false}
                          thumbnailUrl={course.thumbnailUrl}
                          title={course.title}
                        />
                        <div className="flex flex-1 flex-col px-4 pt-4 pb-1">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-normal text-[#8E96AB]">
                            <span className="font-mono text-[#9DA3B2]">{course.code}</span>
                            <span className="inline-flex items-center gap-1.5">
                              <StatusDotIcon live={false} />
                              <span>{statusLabel}</span>
                            </span>
                          </div>
                          <h2 className="mt-1.5 text-[18px] leading-[1.25] font-semibold tracking-[-0.015em] text-[#F5F1E8] lg:text-[15.5px] xl:text-[18px]">
                            {course.title}
                          </h2>
                          <p className="mt-1 text-[13px] leading-[1.5] text-[#9DA3B2]">
                            {course.instructor}
                          </p>
                        </div>
                      </button>
                    )}

                    {/* Bottom row: course subtitle and bookmark toggle */}
                    <div className="flex items-center justify-between gap-2 px-4 pb-3">
                      <span className="truncate text-[12px] text-[#7D8496]">
                        {course.subtitle}
                      </span>
                      <button
                        type="button"
                        aria-pressed={isSaved}
                        aria-label={
                          isSaved
                            ? `Remove ${course.title} (${course.subtitle}) from My learning`
                            : `Save ${course.title} (${course.subtitle}) to My learning`
                        }
                        title={isSaved ? "Saved in My learning" : "Save to My learning"}
                        onClick={() => toggleSavedCourse(course.id)}
                        className={`-mr-2 inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors ${
                          isSaved
                            ? "text-[#DFC278] hover:text-[#F5F1E8]"
                            : "text-[#6F778D] hover:text-[#D8DBE0]"
                        }`}
                      >
                        <BookmarkIcon saved={isSaved} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl bg-[#13161E] px-6 py-14 text-center">
              <h2 className="text-xl leading-[1.25] font-semibold text-[#F5F1E8]">
                {showingMyLearning && !query.trim()
                  ? "No saved courses yet."
                  : "No matching courses found."}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-[1.68] text-[#9DA3B2]">
                {showingMyLearning && !query.trim()
                  ? "Bookmark any course to pin it to My learning, or start practicing Purdue MA 261 right now."
                  : "Try searching for calculus, Java, Python, SymPy, or double integrals."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setView("all");
                    setQuery("");
                  }}
                  className="inline-flex min-h-[48px] cursor-pointer items-center justify-center rounded-xl border-0 bg-[#D8DBE0] px-6 text-sm font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
                >
                  Browse all courses
                </button>
                <Link
                  href="/practice"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-xl border-0 bg-[#1F2432] px-6 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#282E40]"
                >
                  Open MA 261 Practice →
                </Link>
              </div>
            </div>
          )}
            </>
          )}
        </main>
      </div>

      {/* Course preview dialog for upcoming courses (flat, borderless, no glow) */}
      {previewCourse && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#06070A]/80 px-4"
          onPointerDown={(event) => {
            if (event.target === event.currentTarget) {
              setPreviewCourse(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="course-preview-title"
            className="w-full max-w-md overflow-hidden rounded-2xl bg-[#13161E]"
          >
            <CourseThumbnail
              previewKind={previewCourse.previewKind}
              code={previewCourse.code}
              statusLabel={previewCourse.isUserCreated ? "Created" : "Coming soon"}
              isLive={false}
              thumbnailUrl={previewCourse.thumbnailUrl}
              title={previewCourse.title}
            />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-normal text-[#8E96AB]">
                    <span className="font-mono text-[#9DA3B2]">{previewCourse.code}</span>
                    <span className="inline-flex items-center gap-1.5">
                      <StatusDotIcon live={false} />
                      <span>
                        {previewCourse.isUserCreated ? "Created" : "Coming soon"}
                      </span>
                    </span>
                  </div>
                  <h2
                    id="course-preview-title"
                    className="mt-1.5 text-2xl leading-[1.2] font-semibold tracking-[-0.015em] text-[#F5F1E8]"
                  >
                    {previewCourse.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#9DA3B2]">
                    {previewCourse.instructor}
                  </p>
                  <p className="mt-0.5 text-xs text-[#7D8496]">
                    {previewCourse.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewCourse(null)}
                  aria-label="Close course preview"
                  className="-mt-1 -mr-2 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#9DA3B2] transition-colors hover:text-[#F5F1E8]"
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

              <p className="mt-4 text-[15px] leading-[1.68] text-[#B2B7C4]">
                {previewCourse.description}
              </p>

              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#B8BECB]">
                {previewCourse.topics.map((topic) => (
                  <li key={topic}>{topic}</li>
                ))}
              </ul>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => toggleSavedCourse(previewCourse.id)}
                  className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center rounded-xl border-0 bg-[#D8DBE0] px-4 text-sm font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
                >
                  {savedIds.has(previewCourse.id)
                    ? "Remove from My learning"
                    : "Save to My learning"}
                </button>
                <Link
                  href="/practice"
                  onClick={() => setPreviewCourse(null)}
                  className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border-0 bg-[#1F2432] px-4 text-sm font-medium text-[#F5F1E8] transition-colors hover:bg-[#282E40]"
                >
                  Practice MA 261 →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
