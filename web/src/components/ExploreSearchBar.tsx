"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { AnswerType, Problem } from "@/types/problem";

const TYPE_LABELS: Record<AnswerType, string> = {
  expression: "Expression",
  vector: "Vector",
  equation: "Equation",
};

interface ExploreSearchBarProps {
  problems: Problem[];
}

interface SearchOption {
  id: string;
  href: string;
  badge: string;
  title: string;
  subtitle: string;
  tag: string;
  featured?: boolean;
}

export function ExploreSearchBar({ problems }: ExploreSearchBarProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const normalized = query.trim().toLowerCase();

  const options = useMemo<SearchOption[]>(() => {
    const items: SearchOption[] = [];

    const courseMatches =
      normalized.length === 0 ||
      "purdue ma 261 multivariate calculus practice exam".includes(normalized);

    if (courseMatches) {
      items.push({
        id: "course-ma261",
        href: "/practice",
        badge: "MA 261",
        title: "Purdue MA 261 · Multivariate Calculus",
        subtitle: `${problems.length} symbolic practice problems · SymPy equivalence grader`,
        tag: "Enter",
        featured: true,
      });
    }

    problems.forEach((problem, index) => {
      const searchable =
        `${problem.title} ${problem.topic} ${problem.answerType} ${problem.id}`.toLowerCase();
      if (normalized.length === 0 || searchable.includes(normalized)) {
        items.push({
          id: problem.id,
          href: `/practice?problem=${encodeURIComponent(problem.id)}`,
          badge: String(index + 1).padStart(2, "0"),
          title: problem.title,
          subtitle: problem.topic,
          tag: TYPE_LABELS[problem.answerType],
        });
      }
    });

    return items;
  }, [normalized, problems]);

  const safeActiveIndex = options.length > 0 ? Math.min(activeIndex, options.length - 1) : -1;

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleGlobalKeyDown(event: KeyboardEvent) {
      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  function navigateToSelected() {
    if (safeActiveIndex >= 0 && options[safeActiveIndex]) {
      setOpen(false);
      router.push(options[safeActiveIndex].href);
      return;
    }
    if (normalized.length === 0) {
      setOpen(false);
      router.push("/practice");
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      inputRef.current?.blur();
      return;
    }

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      if (options.length > 0) {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
      return;
    }

    if (event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      if (options.length > 0) {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
      return;
    }

    if (event.key === "Enter") {
      event.preventDefault();
      navigateToSelected();
    }
  }

  return (
    <div
      ref={containerRef}
      className="relative w-[min(90vw,27rem)]"
    >
      {open && (
        <div
          id="explore-archive-listbox"
          role="listbox"
          aria-label="Explore AutoMATA problems"
          className="absolute right-0 bottom-full left-0 mb-3 overflow-hidden rounded-xl border border-[#C8A85A]/35 bg-[#0C0D12]/95 shadow-[0_24px_64px_rgba(0,0,0,0.78)] backdrop-blur-xl"
        >
          <div className="flex items-center justify-between border-b border-[#232736] px-4 py-2.5 text-[11px] tracking-[0.14em] text-[#A7A093] uppercase">
            <span>Problem Archive</span>
            <span className="font-mono text-[#DFC278]">
              {normalized ? `${options.length} match${options.length === 1 ? "" : "es"}` : "Purdue MA 261"}
            </span>
          </div>

          {options.length > 0 ? (
            <ul className="max-h-[min(46svh,21rem)] divide-y divide-[#1C202D] overflow-y-auto p-1.5">
              {options.map((option, idx) => {
                const isActive = idx === safeActiveIndex;
                return (
                  <li key={option.id} role="option" aria-selected={isActive}>
                    <Link
                      href={option.href}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
                        isActive
                          ? "bg-[#1A1D28] text-[#F5F1E8]"
                          : "text-[#D9D4CA] hover:bg-[#151822]"
                      }`}
                    >
                      <span
                        className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[11px] ${
                          option.featured
                            ? "border-[#C8A85A]/50 bg-[#C8A85A]/15 text-[#E5C87B]"
                            : "border-[#2A2E3D] bg-[#101219] text-[#A7A093]"
                        }`}
                      >
                        {option.badge}
                      </span>

                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium text-[#F5F1E8]">
                          {option.title}
                        </span>
                        <span className="block truncate text-xs text-[#9C978B]">
                          {option.subtitle}
                        </span>
                      </span>

                      <span
                        className={`shrink-0 font-mono text-[11px] ${
                          option.featured ? "text-[#E5C87B]" : "text-[#8E96AB]"
                        }`}
                      >
                        {option.tag}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-4 py-6 text-center">
              <p className="text-sm text-[#D9D4CA]">
                No MA 261 problems match <span className="font-mono text-[#E5C87B]">&ldquo;{query}&rdquo;</span>
              </p>
              <div className="mt-3 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    setActiveIndex(0);
                    inputRef.current?.focus();
                  }}
                  className="rounded-md border border-[#2C3142] px-3 py-1.5 text-xs font-medium text-[#D9D4CA] transition-colors hover:border-[#C8A85A]/50 hover:text-[#F5F1E8]"
                >
                  Clear search
                </button>
                <Link
                  href="/practice"
                  onClick={() => setOpen(false)}
                  className="rounded-md border border-[#C8A85A]/50 bg-[#C8A85A]/15 px-3 py-1.5 text-xs font-medium text-[#E5C87B] transition-colors hover:bg-[#C8A85A]/25"
                >
                  Open all problems →
                </Link>
              </div>
            </div>
          )}
        </div>
      )}

      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          navigateToSelected();
        }}
        className="group flex h-[54px] items-center gap-3 rounded-xl border border-[#DFC278]/50 bg-[#0B0C10]/84 px-4 shadow-[0_18px_50px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 hover:border-[#E5C87B]/80 hover:bg-[#0B0C10]/90 focus-within:border-[#E5C87B] focus-within:bg-[#0B0C10]/94 focus-within:shadow-[0_20px_54px_rgba(0,0,0,0.75),0_0_0_3px_rgba(200,168,90,0.24)]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-[18px] w-[18px] shrink-0 text-[#DFC278]"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.8-3.8" />
        </svg>

        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls="explore-archive-listbox"
          aria-autocomplete="list"
          aria-label="Explore AutoMATA courses and problems"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setOpen(true);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Explore"
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-medium tracking-[0.02em] text-[#F5F1E8] placeholder:text-[#EAE3D5]/88 focus:outline-none [&::-webkit-search-cancel-button]:appearance-none"
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            aria-label="Clear search query"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#A7A093] transition-colors hover:bg-white/10 hover:text-[#F5F1E8]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-3.5 w-3.5"
            >
              <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
            </svg>
          </button>
        )}

        <button
          type="submit"
          aria-label="Explore MA 261 practice"
          title="Open MA 261 practice"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#C8A85A]/35 bg-[#C8A85A]/12 text-[#E5C87B] transition-colors hover:border-[#E5C87B]/70 hover:bg-[#C8A85A]/24"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4"
          >
            <path d="M4.5 10h11" />
            <path d="m11 5.5 4.5 4.5L11 14.5" />
          </svg>
        </button>
      </form>
    </div>
  );
}
