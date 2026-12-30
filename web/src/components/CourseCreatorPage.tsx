"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CREATOR_TABS,
  LESSON_TYPE_LABELS,
  REMINDER_CADENCE_LABELS,
  createDraftId,
  createEmptyDraft,
  formatPricingSummary,
  formatTotalTime,
  getDraftChecklist,
  getTotalDraftMinutes,
  getTotalLessonCount,
  loadCreatorDraft,
  saveCreatorDraft,
  type CourseCreatorDraft,
  type CreatorCourseSummary,
  type CreatorTabId,
  type LessonType,
  type PricingTier,
  type ReminderCadence,
} from "@/lib/course-creator";
import { Input } from "./ui/Input";

interface CourseCreatorPageProps {
  userId: string;
  initialCourses: CreatorCourseSummary[];
  initialCourseId?: string;
}

function ArrowLeftIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:-translate-x-0.5"
    >
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  );
}

function CheckIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
    >
      <path d="M3.5 5.5h13" />
      <path d="M7.5 5.5V3.8a.8.8 0 0 1 .8-.8h3.4a.8.8 0 0 1 .8.8v1.7" />
      <path d="M6 5.5 6.8 16a1 1 0 0 0 1 .9h4.4a1 1 0 0 0 1-.9L14 5.5" />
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
      className="h-3.5 w-3.5 shrink-0"
    >
      <path d="M8 3.25v9.5M3.25 8h9.5" />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="pointer-events-none h-3.5 w-3.5 shrink-0 text-[#9DA3B2]"
    >
      <path d="m4 6 4 4 4-4" />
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

export function CourseCreatorPage({
  userId,
  initialCourses,
  initialCourseId,
}: CourseCreatorPageProps) {
  const defaultSelectedCourse = useMemo(() => {
    if (initialCourseId) {
      const matched = initialCourses.find((course) => course.id === initialCourseId);
      if (matched) return matched;
    }
    return initialCourses[0] ?? null;
  }, [initialCourseId, initialCourses]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>(
    defaultSelectedCourse?.id ?? "new",
  );
  const [activeTab, setActiveTab] = useState<CreatorTabId>("learners");
  const [draft, setDraft] = useState<CourseCreatorDraft>(() =>
    createEmptyDraft(defaultSelectedCourse?.title ?? ""),
  );
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [courseMenuOpen, setCourseMenuOpen] = useState(false);
  const courseMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!courseMenuOpen) return;
    function handleOutsideClick(event: MouseEvent) {
      if (courseMenuRef.current && !courseMenuRef.current.contains(event.target as Node)) {
        setCourseMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setCourseMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [courseMenuOpen]);

  const selectedCourse = useMemo(
    () => initialCourses.find((course) => course.id === selectedCourseId) ?? null,
    [initialCourses, selectedCourseId],
  );

  const scopeKey = `${userId}:${selectedCourseId}`;

  useEffect(() => {
    const loaded = loadCreatorDraft(scopeKey, selectedCourse?.title ?? "");
    setDraft(loaded);
    setConfirmReset(false);
    setHydratedKey(scopeKey);
  }, [scopeKey, selectedCourse?.title]);

  useEffect(() => {
    if (hydratedKey !== scopeKey) return;
    saveCreatorDraft(scopeKey, draft);
  }, [draft, hydratedKey, scopeKey]);

  const totalMinutes = useMemo(() => getTotalDraftMinutes(draft), [draft]);
  const totalTimeLabel = formatTotalTime(totalMinutes);
  const lessonCount = useMemo(() => getTotalLessonCount(draft), [draft]);
  const checklist = useMemo(() => getDraftChecklist(draft), [draft]);

  const tabDoneMap = useMemo(() => {
    const map: Record<CreatorTabId, boolean> = {
      learners: false,
      curriculum: false,
      pricing: false,
      automations: false,
      finalize: checklist.every((item) => item.done),
    };
    for (const item of checklist) {
      if (item.id === "learners") map.learners = item.done;
      if (item.id === "curriculum") map.curriculum = item.done;
      if (item.id === "pricing") map.pricing = item.done;
      if (item.id === "automations") map.automations = item.done;
    }
    return map;
  }, [checklist]);

  const activeTabIndex = CREATOR_TABS.findIndex((tab) => tab.id === activeTab);
  const activeTabDef = CREATOR_TABS[activeTabIndex] ?? CREATOR_TABS[0];
  const prevTab = activeTabIndex > 0 ? CREATOR_TABS[activeTabIndex - 1] : null;
  const nextTab =
    activeTabIndex < CREATOR_TABS.length - 1 ? CREATOR_TABS[activeTabIndex + 1] : null;

  function updateDraft(updater: (current: CourseCreatorDraft) => CourseCreatorDraft) {
    setDraft((current) => ({
      ...updater(current),
      updatedAt: new Date().toISOString(),
    }));
  }

  function updateListItem(
    field: "outcomes" | "prerequisites",
    index: number,
    value: string,
  ) {
    updateDraft((current) => {
      const next = [...current[field]];
      next[index] = value;
      return { ...current, [field]: next };
    });
  }

  function addListItem(field: "outcomes" | "prerequisites") {
    updateDraft((current) => ({
      ...current,
      [field]: [...current[field], ""],
    }));
  }

  function removeListItem(field: "outcomes" | "prerequisites", index: number) {
    updateDraft((current) => {
      const next = current[field].filter((_, itemIndex) => itemIndex !== index);
      return { ...current, [field]: next.length > 0 ? next : [""] };
    });
  }

  function addSection() {
    updateDraft((current) => ({
      ...current,
      sections: [
        ...current.sections,
        {
          id: createDraftId("section"),
          title: `Section ${current.sections.length + 1}: New Module`,
          lessons: [],
        },
      ],
    }));
  }

  function updateSectionTitle(sectionId: string, title: string) {
    updateDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId ? { ...section, title } : section,
      ),
    }));
  }

  function removeSection(sectionId: string) {
    updateDraft((current) => {
      const remaining = current.sections.filter((section) => section.id !== sectionId);
      return {
        ...current,
        sections:
          remaining.length > 0
            ? remaining
            : [{ id: createDraftId("section"), title: "Section 1: Foundations", lessons: [] }],
      };
    });
  }

  function addLesson(sectionId: string) {
    updateDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              lessons: [
                ...section.lessons,
                {
                  id: createDraftId("lesson"),
                  title: "",
                  type: "lesson",
                  durationMinutes: 15,
                },
              ],
            }
          : section,
      ),
    }));
  }

  function updateLesson(
    sectionId: string,
    lessonId: string,
    patch: Partial<{ title: string; type: LessonType; durationMinutes: number }>,
  ) {
    updateDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              lessons: section.lessons.map((lesson) =>
                lesson.id === lessonId ? { ...lesson, ...patch } : lesson,
              ),
            }
          : section,
      ),
    }));
  }

  function removeLesson(sectionId: string, lessonId: string) {
    updateDraft((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              lessons: section.lessons.filter((lesson) => lesson.id !== lessonId),
            }
          : section,
      ),
    }));
  }

  function handleResetDraft() {
    const fresh = createEmptyDraft(selectedCourse?.title ?? "");
    setDraft(fresh);
    saveCreatorDraft(scopeKey, fresh);
    setConfirmReset(false);
    setActiveTab("learners");
  }

  return (
    <div className="min-h-svh bg-[#0B0C0F] text-[#F5F1E8]">
      {/* Top header matching assets/designs/coursecreator.png */}
      <header className="border-b border-[#292A2E] bg-[#0B0C0F]">
        <div className="flex min-h-[64px] flex-wrap items-center gap-x-4 gap-y-2.5 px-4 py-2.5 sm:px-6 lg:flex-nowrap lg:gap-5 lg:px-8 lg:py-2">
          <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-start">
            <Link
              href="/creator"
              className="group -ml-2 inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-lg px-2 text-sm font-medium text-[#D5D6D8] transition-colors hover:text-white"
            >
              <ArrowLeftIcon />
              <span>Courses</span>
            </Link>

            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-normal text-[#A7A093] sm:hidden">
              <DraftIcon />
              <span>Draft</span>
            </span>
          </div>

          <span aria-hidden="true" className="hidden h-5 w-px shrink-0 bg-[#292A2E] sm:block" />

          <div className="flex w-full min-w-0 items-center gap-4 sm:w-auto sm:flex-1 sm:gap-5">
            <label htmlFor="creator-course-name" className="sr-only">
              Course Name
            </label>
            <input
              id="creator-course-name"
              type="text"
              maxLength={120}
              value={draft.courseName}
              onChange={(event) =>
                updateDraft((current) => ({
                  ...current,
                  courseName: event.target.value,
                }))
              }
              placeholder="Course Name"
              className="automata-input h-11 w-full min-w-0 flex-1 truncate rounded-md border border-transparent bg-transparent px-2 text-[16px] font-semibold tracking-[-0.015em] text-[#F5F1E8] placeholder:text-[#7D8496] hover:border-[#292A2E] hover:bg-[#121316] focus:border-[#292A2E] focus:bg-[#121316] sm:max-w-[300px] sm:flex-none sm:text-[17px]"
            />

            <span className="hidden shrink-0 items-center gap-1.5 text-xs font-normal text-[#A7A093] sm:inline-flex">
              <DraftIcon />
              <span>Draft</span>
            </span>

            <span className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-normal text-[#9DA3B2] sm:inline-flex">
              <span>Total Time</span>
              <span className="font-mono text-[#F5F1E8]">{totalTimeLabel}</span>
            </span>
          </div>

          <div className="flex w-full items-center justify-between gap-3 border-t border-[#292A2E]/60 pt-2.5 sm:w-auto sm:justify-end sm:border-t-0 sm:pt-0 lg:shrink-0">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-normal text-[#9DA3B2] sm:hidden">
              <span>Total Time</span>
              <span className="font-mono text-[#F5F1E8]">{totalTimeLabel}</span>
            </span>

            {initialCourses.length > 0 && (
              <div ref={courseMenuRef} className="relative flex min-w-0 items-center">
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={courseMenuOpen}
                  aria-label="Select course draft"
                  onClick={() => setCourseMenuOpen((open) => !open)}
                  className="ui-input flex h-11 min-h-11 max-w-[210px] cursor-pointer items-center justify-between gap-2 px-3 text-xs text-[#D5D6D8] transition-colors hover:bg-[#191A1E] sm:max-w-[230px]"
                >
                  <span className="truncate">
                    {selectedCourse ? selectedCourse.title : "New blank draft"}
                  </span>
                  <ChevronDownIcon />
                </button>
                {courseMenuOpen && (
                  <ul
                    role="listbox"
                    aria-label="Course drafts"
                    className="absolute top-[calc(100%+6px)] right-0 z-40 min-w-[220px] overflow-hidden rounded-lg border border-[#292A2E] bg-[#121316] py-1"
                  >
                    {initialCourses.map((course) => {
                      const active = course.id === selectedCourseId;
                      return (
                        <li key={course.id} role="option" aria-selected={active}>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCourseId(course.id);
                              setCourseMenuOpen(false);
                            }}
                            className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-3 text-left text-xs transition-colors ${
                              active
                                ? "bg-[#191A1E] font-medium text-[#F5F1E8]"
                                : "text-[#B8BECB] hover:bg-[#191A1E] hover:text-[#F5F1E8]"
                            }`}
                          >
                            <span className="truncate">{course.title}</span>
                            {active && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#D5D6D8]" />}
                          </button>
                        </li>
                      );
                    })}
                    <li
                      role="option"
                      aria-selected={selectedCourseId === "new"}
                      className="mt-1 border-t border-[#292A2E] pt-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedCourseId("new");
                          setCourseMenuOpen(false);
                        }}
                        className={`flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-3 text-left text-xs transition-colors ${
                          selectedCourseId === "new"
                            ? "bg-[#191A1E] font-medium text-[#F5F1E8]"
                            : "text-[#B8BECB] hover:bg-[#191A1E] hover:text-[#F5F1E8]"
                        }`}
                      >
                        <span>New blank draft</span>
                        {selectedCourseId === "new" && (
                          <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[#D5D6D8]" />
                        )}
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Two-column studio body matching assets/designs/coursecreator.png */}
      <div className="grid min-h-[calc(100svh-65px)] grid-cols-1 md:grid-cols-[232px_1fr] lg:grid-cols-[256px_1fr]">
        {/* Left vertical navigation rail */}
        <aside className="flex flex-col border-b border-[#292A2E] bg-[#0B0C0F] md:border-r md:border-b-0">
          <nav
            aria-label="Course creator steps"
            className="flex flex-wrap gap-1.5 px-4 py-3 md:flex-col md:flex-nowrap md:gap-1 md:px-4 md:py-6"
          >
            {CREATOR_TABS.map((tab) => {
              const active = tab.id === activeTab;
              const done = tabDoneMap[tab.id];
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? "step" : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex min-h-[44px] shrink-0 cursor-pointer items-center justify-between gap-2.5 rounded-lg px-3 text-left text-[14px] whitespace-nowrap transition-colors md:w-full md:py-2.5 ${
                    active
                      ? "bg-[#191A1E] font-medium text-[#F5F1E8]"
                      : "text-[#9DA3B2] hover:bg-[#121316] hover:text-[#F5F1E8]"
                  }`}
                >
                  <span>{tab.label}</span>
                  {done && (
                    <CheckIcon className="h-3.5 w-3.5 shrink-0 text-emerald-300/90" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="mt-auto hidden px-4 py-6 md:block">
            <Link
              href="/courses/create?from=creator"
              className="ui-button ui-button-secondary min-h-[44px] w-full text-xs"
            >
              Add course
            </Link>
          </div>
        </aside>

        {/* Right workspace pane */}
        <main className="flex min-w-0 flex-col bg-[#0B0C0F]">
          {/* Section heading bar above horizontal divider */}
          <div className="border-b border-[#292A2E] px-5 py-5 sm:px-8 sm:py-6">
            <h1 className="text-[24px] leading-[1.2] font-semibold tracking-[-0.02em] text-[#F5F1E8] sm:text-[28px]">
              {activeTabDef.heading}
            </h1>
            <p className="mt-1.5 max-w-2xl text-[14px] leading-[1.6] text-[#9DA3B2] sm:text-[15px]">
              {activeTabDef.description}
            </p>
          </div>

          {/* Active tab content */}
          <div className="flex-1 px-5 py-6 sm:px-8 sm:py-8">
            <div className="max-w-[780px] space-y-8">
              {activeTab === "learners" && (
                <>
                  <section aria-labelledby="outcomes-label" className="space-y-3">
                    <div>
                      <h2
                        id="outcomes-label"
                        className="text-[15px] font-semibold text-[#F5F1E8]"
                      >
                        What will learners be able to do?
                      </h2>
                      <p className="mt-1 text-xs leading-[1.5] text-[#8E96AB]">
                        List concrete skills or problems students will master by the end.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      {draft.outcomes.map((outcome, index) => (
                        <div key={`outcome-${index}`} className="flex items-center gap-2">
                          <label htmlFor={`outcome-${index}`} className="sr-only">
                            Learning outcome {index + 1}
                          </label>
                          <Input
                            id={`outcome-${index}`}
                            type="text"
                            value={outcome}
                            onChange={(event) =>
                              updateListItem("outcomes", index, event.target.value)
                            }
                            placeholder="e.g. Compute gradients cleanly"
                            className="h-11 min-h-11 flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => removeListItem("outcomes", index)}
                            aria-label={`Remove learning outcome ${index + 1}`}
                            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8E96AB] transition-colors hover:bg-[#191A1E] hover:text-[#F3B4B4]"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => addListItem("outcomes")}
                      className="ui-button ui-button-secondary min-h-[44px] px-4 text-xs sm:text-sm"
                    >
                      <PlusIcon />
                      <span>Add outcome</span>
                    </button>
                  </section>

                  <section aria-labelledby="prereqs-label" className="space-y-3">
                    <div>
                      <h2
                        id="prereqs-label"
                        className="text-[15px] font-semibold text-[#F5F1E8]"
                      >
                        Prerequisites
                      </h2>
                      <p className="mt-1 text-xs leading-[1.5] text-[#8E96AB]">
                        Note any prior courses, math background, or tools required.
                      </p>
                    </div>
                    <div className="space-y-2.5">
                      {draft.prerequisites.map((prereq, index) => (
                        <div key={`prereq-${index}`} className="flex items-center gap-2">
                          <label htmlFor={`prereq-${index}`} className="sr-only">
                            Prerequisite {index + 1}
                          </label>
                          <Input
                            id={`prereq-${index}`}
                            type="text"
                            value={prereq}
                            onChange={(event) =>
                              updateListItem("prerequisites", index, event.target.value)
                            }
                            placeholder="e.g. Single-variable calculus"
                            className="h-11 min-h-11 flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => removeListItem("prerequisites", index)}
                            aria-label={`Remove prerequisite ${index + 1}`}
                            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8E96AB] transition-colors hover:bg-[#191A1E] hover:text-[#F3B4B4]"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => addListItem("prerequisites")}
                      className="ui-button ui-button-secondary min-h-[44px] px-4 text-xs sm:text-sm"
                    >
                      <PlusIcon />
                      <span>Add prerequisite</span>
                    </button>
                  </section>

                  <section aria-labelledby="audience-label" className="space-y-2.5">
                    <label
                      id="audience-label"
                      htmlFor="target-audience"
                      className="block text-[15px] font-semibold text-[#F5F1E8]"
                    >
                      Who is this course for?
                    </label>
                    <textarea
                      id="target-audience"
                      rows={4}
                      value={draft.targetAudience}
                      onChange={(event) =>
                        updateDraft((current) => ({
                          ...current,
                          targetAudience: event.target.value,
                        }))
                      }
                      placeholder="Describe the ideal learner, their goals, and what level of practice they expect."
                      className="ui-input min-h-[120px] w-full resize-y px-3.5 py-3 text-[14px] leading-[1.65] placeholder:text-[#7D8496]"
                    />
                  </section>
                </>
              )}

              {activeTab === "curriculum" && (
                <>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-b border-[#292A2E]/70 pb-4 text-sm text-[#A7A093]">
                    <p>
                      {draft.sections.length}{" "}
                      {draft.sections.length === 1 ? "section" : "sections"},{" "}
                      {lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}
                      <span className="ml-3 font-mono text-[#F5F1E8]">{totalTimeLabel}</span>
                    </p>
                    <button
                      type="button"
                      onClick={addSection}
                      className="ui-button ui-button-primary min-h-[44px] px-4 text-xs font-semibold sm:text-sm"
                    >
                      <PlusIcon />
                      <span>Add section</span>
                    </button>
                  </div>

                  <div className="space-y-8">
                    {draft.sections.map((section, sectionIndex) => {
                      const sectionMinutes = section.lessons.reduce(
                        (sum, lesson) => sum + (Number.isFinite(lesson.durationMinutes) ? Math.max(0, lesson.durationMinutes) : 0),
                        0,
                      );
                      return (
                        <section
                          key={section.id}
                          aria-label={`Section ${sectionIndex + 1}`}
                          className="border-b border-[#292A2E]/60 pb-6 last:border-b-0"
                        >
                          <div className="flex flex-wrap items-center gap-2 pb-3 sm:flex-nowrap">
                            <label htmlFor={`section-title-${section.id}`} className="sr-only">
                              Section {sectionIndex + 1} title
                            </label>
                            <input
                              id={`section-title-${section.id}`}
                              type="text"
                              value={section.title}
                              onChange={(event) =>
                                updateSectionTitle(section.id, event.target.value)
                              }
                              className="automata-input h-11 min-h-11 min-w-0 flex-1 rounded-md border border-transparent bg-transparent px-2 -ml-2 text-[16px] font-semibold text-[#F3F4F6] hover:bg-[#121316] focus:bg-[#121316]"
                            />
                            <span className="shrink-0 whitespace-nowrap font-mono text-xs text-[#8E96AB]">
                              {formatTotalTime(sectionMinutes)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeSection(section.id)}
                              aria-label={`Remove ${section.title || `Section ${sectionIndex + 1}`}`}
                              className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8E96AB] transition-colors hover:bg-[#191A1E] hover:text-[#F3B4B4]"
                            >
                              <TrashIcon />
                            </button>
                          </div>

                          <div className="space-y-3">
                            {section.lessons.length === 0 ? (
                              <p className="text-xs text-[#7D8496]">
                                No lessons in this section yet.
                              </p>
                            ) : (
                              section.lessons.map((lesson, lessonIndex) => (
                                <div
                                  key={lesson.id}
                                  className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_120px_110px_44px] sm:items-center"
                                >
                                  <div>
                                    <label
                                      htmlFor={`lesson-title-${lesson.id}`}
                                      className="sr-only"
                                    >
                                      Lesson {lessonIndex + 1} title
                                    </label>
                                    <Input
                                      id={`lesson-title-${lesson.id}`}
                                      type="text"
                                      value={lesson.title}
                                      onChange={(event) =>
                                        updateLesson(section.id, lesson.id, {
                                          title: event.target.value,
                                        })
                                      }
                                      placeholder={`Lesson ${lessonIndex + 1} title`}
                                      className="h-11 min-h-11"
                                    />
                                  </div>

                                  <div>
                                    <label
                                      htmlFor={`lesson-type-${lesson.id}`}
                                      className="sr-only"
                                    >
                                      Lesson {lessonIndex + 1} type
                                    </label>
                                    <div className="relative">
                                      <select
                                        id={`lesson-type-${lesson.id}`}
                                        value={lesson.type}
                                        onChange={(event) =>
                                          updateLesson(section.id, lesson.id, {
                                            type: event.target.value as LessonType,
                                          })
                                        }
                                        className="ui-input h-11 min-h-11 w-full cursor-pointer appearance-none py-0 pr-8 pl-3 text-sm leading-normal"
                                      >
                                        {(Object.keys(LESSON_TYPE_LABELS) as LessonType[]).map(
                                          (typeKey) => (
                                            <option
                                              key={typeKey}
                                              value={typeKey}
                                              className="bg-[#121316]"
                                            >
                                              {LESSON_TYPE_LABELS[typeKey]}
                                            </option>
                                          ),
                                        )}
                                      </select>
                                      <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
                                        <ChevronDownIcon />
                                      </span>
                                    </div>
                                  </div>

                                  <div className="relative">
                                    <label
                                      htmlFor={`lesson-minutes-${lesson.id}`}
                                      className="sr-only"
                                    >
                                      Duration in minutes for lesson {lessonIndex + 1}
                                    </label>
                                    <Input
                                      id={`lesson-minutes-${lesson.id}`}
                                      type="number"
                                      min={0}
                                      max={600}
                                      value={lesson.durationMinutes}
                                      onChange={(event) => {
                                        const parsed = Number.parseInt(
                                          event.target.value,
                                          10,
                                        );
                                        updateLesson(section.id, lesson.id, {
                                          durationMinutes: Number.isFinite(parsed)
                                            ? Math.min(600, Math.max(0, parsed))
                                            : 0,
                                        });
                                      }}
                                      className="h-11 min-h-11 pr-10 font-mono text-sm"
                                    />
                                    <span
                                      aria-hidden="true"
                                      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-[#7D8496]"
                                    >
                                      min
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => removeLesson(section.id, lesson.id)}
                                    aria-label={`Remove lesson ${lesson.title || lessonIndex + 1}`}
                                    className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#8E96AB] transition-colors hover:bg-[#191A1E] hover:text-[#F3B4B4]"
                                  >
                                    <TrashIcon />
                                  </button>
                                </div>
                              ))
                            )}

                            <button
                              type="button"
                              onClick={() => addLesson(section.id)}
                              className="ui-button ui-button-secondary min-h-[44px] px-3.5 text-xs"
                            >
                              <PlusIcon />
                              <span>Add lesson</span>
                            </button>
                          </div>
                        </section>
                      );
                    })}
                  </div>
                </>
              )}

              {activeTab === "pricing" && (
                <div className="space-y-6">
                  <fieldset className="space-y-3 border-0 p-0">
                    <legend className="text-[15px] font-semibold text-[#F5F1E8]">
                      Enrollment tier
                    </legend>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {(
                        [
                          { id: "free", title: "Free", note: "Open access for learners" },
                          { id: "paid", title: "One-time price", note: "Single enrollment fee" },
                          { id: "license", title: "Seat license", note: "Per-student pricing" },
                        ] as { id: PricingTier; title: string; note: string }[]
                      ).map((option) => {
                        const selected = draft.pricingTier === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() =>
                              updateDraft((current) => ({
                                ...current,
                                pricingTier: option.id,
                              }))
                            }
                            className={`flex min-h-[72px] cursor-pointer flex-col items-start justify-center rounded-lg px-4 py-3 text-left transition-colors ${
                              selected
                                ? "bg-[#22252E] text-[#F5F1E8]"
                                : "bg-[#121316] text-[#B8BECB] hover:bg-[#191A1E]"
                            }`}
                          >
                            <span className="text-sm font-semibold">{option.title}</span>
                            <span className="mt-0.5 text-xs text-[#8E96AB]">{option.note}</span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  {draft.pricingTier !== "free" && (
                    <div className="max-w-[260px] space-y-2">
                      <label
                        htmlFor="creator-price-usd"
                        className="block text-sm font-medium text-[#F5F1E8]"
                      >
                        Price (USD)
                        {draft.pricingTier === "license" ? " per seat" : ""}
                      </label>
                      <div className="relative">
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-[#8E96AB]"
                        >
                          $
                        </span>
                        <Input
                          id="creator-price-usd"
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft.priceUsd}
                          onChange={(event) =>
                            updateDraft((current) => ({
                              ...current,
                              priceUsd: event.target.value,
                            }))
                          }
                          placeholder="29.00"
                          className="h-11 min-h-11 pl-7 font-mono"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <label
                      htmlFor="creator-access-note"
                      className="block text-sm font-medium text-[#F5F1E8]"
                    >
                      Access & refund notes
                    </label>
                    <textarea
                      id="creator-access-note"
                      rows={3}
                      value={draft.accessNote}
                      onChange={(event) =>
                        updateDraft((current) => ({
                          ...current,
                          accessNote: event.target.value,
                        }))
                      }
                      placeholder="Optional note on enrollment windows, scholarships, or institutional access."
                      className="ui-input min-h-[100px] w-full resize-y px-3.5 py-3 text-[14px] leading-[1.65] placeholder:text-[#7D8496]"
                    />
                  </div>
                </div>
              )}

              {activeTab === "automations" && (
                <div className="divide-y divide-[#292A2E]/60">
                  <div className="space-y-4 pb-6">
                    <div className="flex items-start gap-6">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold text-[#F5F1E8]">
                          Welcome message
                        </h2>
                        <p className="mt-1 text-xs leading-[1.5] text-[#8E96AB]">
                          Sent when a learner joins the course for the first time.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.welcomeEnabled}
                        aria-label="Toggle welcome message"
                        onClick={() =>
                          updateDraft((current) => ({
                            ...current,
                            welcomeEnabled: !current.welcomeEnabled,
                          }))
                        }
                        className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-xs font-normal transition-colors hover:bg-[#191A1E] ${
                          draft.welcomeEnabled ? "text-[#F5F1E8]" : "text-[#8E96AB]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            draft.welcomeEnabled ? "bg-emerald-300/90" : "bg-[#535865]"
                          }`}
                        />
                        <span>{draft.welcomeEnabled ? "Enabled" : "Off"}</span>
                      </button>
                    </div>
                    {draft.welcomeEnabled && (
                      <div>
                        <label htmlFor="welcome-message" className="sr-only">
                          Welcome message text
                        </label>
                        <textarea
                          id="welcome-message"
                          rows={3}
                          value={draft.welcomeMessage}
                          onChange={(event) =>
                            updateDraft((current) => ({
                              ...current,
                              welcomeMessage: event.target.value,
                            }))
                          }
                          className="ui-input w-full resize-y px-3.5 py-2.5 text-sm leading-[1.6]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 py-6">
                    <div className="flex items-start gap-6">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold text-[#F5F1E8]">
                          Milestone check-in
                        </h2>
                        <p className="mt-1 text-xs leading-[1.5] text-[#8E96AB]">
                          Nudge learners who pause midway through practice sets.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.reminderEnabled}
                        aria-label="Toggle milestone check-in"
                        onClick={() =>
                          updateDraft((current) => ({
                            ...current,
                            reminderEnabled: !current.reminderEnabled,
                          }))
                        }
                        className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-xs font-normal transition-colors hover:bg-[#191A1E] ${
                          draft.reminderEnabled ? "text-[#F5F1E8]" : "text-[#8E96AB]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            draft.reminderEnabled ? "bg-emerald-300/90" : "bg-[#535865]"
                          }`}
                        />
                        <span>{draft.reminderEnabled ? "Enabled" : "Off"}</span>
                      </button>
                    </div>
                    {draft.reminderEnabled && (
                      <div className="max-w-[260px] space-y-1.5">
                        <label
                          htmlFor="reminder-cadence"
                          className="block text-xs font-medium text-[#A7A093]"
                        >
                          Cadence
                        </label>
                        <div className="relative">
                          <select
                            id="reminder-cadence"
                            value={draft.reminderCadence}
                            onChange={(event) =>
                              updateDraft((current) => ({
                                ...current,
                                reminderCadence: event.target.value as ReminderCadence,
                              }))
                            }
                            className="ui-input h-11 min-h-11 w-full cursor-pointer appearance-none py-0 pr-8 pl-3 text-sm leading-normal"
                          >
                            {(
                              Object.keys(REMINDER_CADENCE_LABELS) as ReminderCadence[]
                            ).map((cadence) => (
                              <option key={cadence} value={cadence} className="bg-[#121316]">
                                {REMINDER_CADENCE_LABELS[cadence]}
                              </option>
                            ))}
                          </select>
                          <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2">
                            <ChevronDownIcon />
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="space-y-4 py-6">
                    <div className="flex items-start gap-6">
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-semibold text-[#F5F1E8]">
                          Completion note
                        </h2>
                        <p className="mt-1 text-xs leading-[1.5] text-[#8E96AB]">
                          Shown once a learner finishes all lessons in this course.
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.completionEnabled}
                        aria-label="Toggle completion note"
                        onClick={() =>
                          updateDraft((current) => ({
                            ...current,
                            completionEnabled: !current.completionEnabled,
                          }))
                        }
                        className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-2 rounded-md px-2 text-xs font-normal transition-colors hover:bg-[#191A1E] ${
                          draft.completionEnabled ? "text-[#F5F1E8]" : "text-[#8E96AB]"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 rounded-full ${
                            draft.completionEnabled ? "bg-emerald-300/90" : "bg-[#535865]"
                          }`}
                        />
                        <span>{draft.completionEnabled ? "Enabled" : "Off"}</span>
                      </button>
                    </div>
                    {draft.completionEnabled && (
                      <div>
                        <label htmlFor="completion-message" className="sr-only">
                          Completion message text
                        </label>
                        <textarea
                          id="completion-message"
                          rows={3}
                          value={draft.completionMessage}
                          onChange={(event) =>
                            updateDraft((current) => ({
                              ...current,
                              completionMessage: event.target.value,
                            }))
                          }
                          className="ui-input w-full resize-y px-3.5 py-2.5 text-sm leading-[1.6]"
                        />
                      </div>
                    )}
                  </div>

                  <div className="pt-5">
                    <label
                      htmlFor="automations-reviewed"
                      className="flex min-h-[44px] cursor-pointer items-center gap-3 text-sm text-[#D5D6D8]"
                    >
                      <input
                        id="automations-reviewed"
                        type="checkbox"
                        checked={draft.automationsReviewed}
                        onChange={(event) =>
                          updateDraft((current) => ({
                            ...current,
                            automationsReviewed: event.target.checked,
                          }))
                        }
                        className="h-4 w-4 accent-[#D5D6D8]"
                      />
                      <span>Mark automation rules reviewed for this draft</span>
                    </label>
                  </div>
                </div>
              )}

              {activeTab === "finalize" && (
                <div className="space-y-8">
                  <dl className="flex flex-wrap gap-x-12 gap-y-4">
                    <div>
                      <dt className="text-xs text-[#8E96AB]">Sections</dt>
                      <dd className="mt-1 font-mono text-2xl font-semibold text-[#F5F1E8]">
                        {draft.sections.length}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8E96AB]">Lessons</dt>
                      <dd className="mt-1 font-mono text-2xl font-semibold text-[#F5F1E8]">
                        {lessonCount}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8E96AB]">Total Time</dt>
                      <dd className="mt-1 font-mono text-2xl font-semibold text-[#F5F1E8]">
                        {totalTimeLabel}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#8E96AB]">Pricing</dt>
                      <dd className="mt-1 font-mono text-2xl font-semibold text-[#F5F1E8]">
                        {formatPricingSummary(draft)}
                      </dd>
                    </div>
                  </dl>

                  <ul className="divide-y divide-[#292A2E]/60 border-t border-b border-[#292A2E]/60">
                    {checklist.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => setActiveTab(item.tab)}
                          className="flex min-h-[56px] w-full cursor-pointer items-center gap-4 px-2 py-3.5 text-left transition-colors hover:bg-[#121316]"
                        >
                          <CheckIcon
                            className={`h-4 w-4 shrink-0 ${
                              item.done ? "text-emerald-300/90" : "text-[#414247]"
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-[#F5F1E8]">
                              {item.label}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-[#8E96AB]">
                              {item.detail}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-normal text-[#A7A093]">
                            {item.done ? "Edit" : "Open"}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/courses/create?from=creator"
                      className="ui-button ui-button-primary min-h-[44px] px-5 text-sm font-semibold"
                    >
                      Add course
                    </Link>
                    {confirmReset ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleResetDraft}
                          className="ui-button min-h-[44px] rounded-lg bg-[#2B171A] px-4 text-sm text-[#F3B4B4] hover:bg-[#3A1E22]"
                        >
                          Confirm reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="ui-button ui-button-ghost min-h-[44px] px-3 text-sm"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="ui-button ui-button-secondary min-h-[44px] px-4 text-sm"
                      >
                        Reset draft
                      </button>
                    )}
                    <span className="text-xs text-[#7D8496]">
                      Saved locally in this browser
                    </span>
                  </div>
                </div>
              )}

              {/* Step navigation footer */}
              <div className="flex items-center justify-between gap-4 border-t border-[#292A2E] pt-6">
                {prevTab ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(prevTab.id)}
                    className="ui-button ui-button-secondary min-h-[44px] px-4 text-sm"
                  >
                    Back: {prevTab.label}
                  </button>
                ) : (
                  <span />
                )}

                {nextTab ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab(nextTab.id)}
                    className="ui-button ui-button-primary min-h-[44px] px-5 text-sm font-semibold"
                  >
                    Next: {nextTab.label}
                  </button>
                ) : (
                  <Link
                    href="/creator"
                    className="ui-button ui-button-secondary min-h-[44px] px-4 text-sm"
                  >
                    Back to Courses
                  </Link>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
