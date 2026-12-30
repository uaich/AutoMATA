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
import { Input } from "./ui/Input";

interface DashboardPageProps {
  userFullName?: string;
  userEmail?: string;
  totalMa261Problems: number;
  createdCourses?: Course[];
}

type DashboardView = "all" | "my-learning";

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

          <div className="flex items-center gap-3 text-xs sm:gap-5 sm:text-sm">
            <Link
              href="/courses/create"
              className="inline-flex min-h-[44px] items-center whitespace-nowrap font-medium text-[#D8DBE0] transition-colors hover:text-white"
            >
              Create course
            </Link>
            {displayIdentity && (
              <span className="hidden max-w-[180px] truncate text-[#9DA3B2] sm:inline sm:max-w-[260px]">
                {firstName ? `Hi, ${firstName}` : displayIdentity}
              </span>
            )}
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap font-medium text-[#D1D5DB] transition-colors hover:text-white disabled:opacity-60"
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </header>

        {/* Primary top bar matching assets/designs/Dashboard.png */}
        <section
          aria-label="Course search and learning controls"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5 lg:gap-7"
        >
          <div className="flex h-11 min-h-11 w-full shrink-0 items-center gap-3 rounded-lg border border-[#292A2E] bg-[#101114] px-3 sm:w-auto sm:flex-1">
            <SearchIcon />
            <label htmlFor="dashboard-search" className="sr-only">
              Search courses
            </label>
            <Input
              ref={searchInputRef}
              id="dashboard-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="What do you want?"
              className="automata-input h-full min-w-0 flex-1 border-0 bg-transparent px-0 text-[15px] placeholder:text-[#85868B] focus-visible:outline-none [&::-webkit-search-cancel-button]:appearance-none"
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

          <button
            type="button"
            aria-pressed={showingMyLearning}
            onClick={() =>
              setView((prev) => (prev === "my-learning" ? "all" : "my-learning"))
            }
            className={`ui-button h-11 shrink-0 rounded-lg px-6 text-[14px] sm:min-w-[180px] ${
              showingMyLearning
                ? "ui-button-secondary"
                : "ui-button-primary"
            }`}
          >
            <span>My learning</span>
            {hydrated && myLearningCourses.length > 0 && (
              <span className="font-mono text-xs text-[#232736]">
                ({myLearningCourses.length})
              </span>
            )}
          </button>
        </section>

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
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-[#9DA3B2]">
            <p>
              {showingMyLearning ? "My learning" : "Search results"}
              {query.trim() ? (
                <>
                  {" "}
                  for <span className="text-[#F5F1E8]">&ldquo;{query.trim()}&rdquo;</span>
                </>
              ) : null}{" "}
              · {visibleCourses.length}{" "}
              {visibleCourses.length === 1 ? "course" : "courses"}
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

        {/* Course catalog */}
        <main className={showingMyLearning || query.trim() ? "mt-5" : "mt-10 sm:mt-14"}>
          {!showingMyLearning && !query.trim() && (
            <div className="mb-5 flex items-end justify-between border-b border-[#292A2E] pb-3">
              <h1 className="text-lg font-semibold tracking-tight text-[#F1F1EF]">Course catalog</h1>
              <span className="text-xs text-[#85868B]">{visibleCourses.length} courses</span>
            </div>
          )}
          {visibleCourses.length > 0 ? (
            <div
              aria-label="Course catalog"
              className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6"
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
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#292A2E] bg-[#121316] transition-colors hover:border-[#414247] hover:bg-[#17181B]"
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
                        <div aria-hidden="true" className="h-px w-full bg-[#2A2F3F]" />
                        <div className="flex flex-1 flex-col justify-between px-4 pt-3.5 pb-1">
                          <div>
                            <h2 className="text-[18px] leading-[1.25] font-semibold tracking-[-0.015em] text-[#F5F1E8] lg:text-[15.5px] xl:text-[18px]">
                              {course.title}
                            </h2>
                            <p className="mt-1 text-[13px] leading-[1.5] text-[#9DA3B2]">
                              {course.instructor}
                            </p>
                          </div>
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
                        <div aria-hidden="true" className="h-px w-full bg-[#2A2F3F]" />
                        <div className="flex flex-1 flex-col justify-between px-4 pt-3.5 pb-1">
                          <div>
                            <h2 className="text-[18px] leading-[1.25] font-semibold tracking-[-0.015em] text-[#F5F1E8] lg:text-[15.5px] xl:text-[18px]">
                              {course.title}
                            </h2>
                            <p className="mt-1 text-[13px] leading-[1.5] text-[#9DA3B2]">
                              {course.instructor}
                            </p>
                          </div>
                        </div>
                      </button>
                    )}

                    {/* Subtle bottom bar separating course subtitle & save action */}
                    <div className="flex items-center justify-between gap-2 px-4 pb-2.5">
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
            <div aria-hidden="true" className="h-px w-full bg-[#2A2F3F]" />
            <div className="p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2
                    id="course-preview-title"
                    className="text-2xl leading-[1.2] font-semibold tracking-[-0.015em] text-[#F5F1E8]"
                  >
                    {previewCourse.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#9DA3B2]">
                    {previewCourse.subtitle} · {previewCourse.instructor}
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

              <ul className="mt-4 grid grid-cols-2 gap-2 text-xs text-[#D1D5DB]">
                {previewCourse.topics.map((topic) => (
                  <li key={topic} className="rounded-lg bg-[#090A0E] px-3 py-2">
                    {topic}
                  </li>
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
