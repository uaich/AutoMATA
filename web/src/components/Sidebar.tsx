"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthUser } from "@/lib/useAuthUser";
import type { Problem } from "@/types/problem";

interface SidebarProps {
  problems: Problem[];
  selectedId: string;
  solvedIds: Set<string>;
  onSelect: (id: string) => void;
}

export function Sidebar({ problems, selectedId, solvedIds, onSelect }: SidebarProps) {
  const router = useRouter();
  const { user, signOut } = useAuthUser();
  const solvedCount = problems.filter((p) => solvedIds.has(p.id)).length;
  const progressPct = problems.length > 0 ? Math.round((solvedCount / problems.length) * 100) : 0;

  async function handleSignOut() {
    await signOut();
    router.push("/signin");
    router.refresh();
  }

  const rawFullName =
    typeof user?.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";
  const displayName = rawFullName || user?.email || "Guest account";
  const secondaryEmail = rawFullName && user?.email ? user.email : null;

  return (
    <aside
      aria-label="Problem set navigation"
      className="flex w-full shrink-0 flex-col border-b border-[#232736] bg-[#11131A] lg:w-80 lg:border-r lg:border-b-0"
    >
      <div className="border-b border-[#232736] px-5 pt-3 pb-5">
        <Link
          href="/dashboard"
          className="mb-2 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-medium text-[#8E96AB] transition-colors hover:text-[#DFC278]"
        >
          <span aria-hidden="true">←</span>
          <span>Dashboard</span>
        </Link>

        <div>
          <Link
            href="/dashboard"
            className="group inline-flex items-center gap-2.5 rounded-md transition-opacity hover:opacity-90"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md border border-[#C8A85A]/40 bg-[#C8A85A]/10 font-mono text-xs font-semibold text-[#DFC278]">
              ∇
            </span>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-[#F3F4F6] group-hover:text-[#DFC278] transition-colors">
                AutoMATA
              </h1>
              <p className="text-xs text-[#8E96AB]">Purdue MA 261 · Exam Practice</p>
            </div>
          </Link>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#8E96AB]">Progress</span>
            <span className="font-mono text-[#DFC278]">
              {solvedCount} / {problems.length} solved
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#232736]">
            <div
              className="h-full rounded-full bg-[#C8A85A] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>

      <nav className="flex gap-2 overflow-x-auto p-3 lg:flex-col lg:gap-1 lg:overflow-x-visible">
        {problems.map((problem, index) => {
          const isSelected = problem.id === selectedId;
          const isSolved = solvedIds.has(problem.id);
          const num = String(index + 1).padStart(2, "0");

          return (
            <button
              key={problem.id}
              type="button"
              onClick={() => onSelect(problem.id)}
              aria-current={isSelected ? "page" : undefined}
              className={`group flex min-w-[210px] items-start gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors lg:min-w-0 lg:w-full ${
                isSelected
                  ? "border-[#C8A85A]/50 bg-[#161923]"
                  : "border-transparent bg-transparent hover:border-[#232736] hover:bg-[#161923]/60"
              }`}
            >
              <span
                className={`mt-0.5 font-mono text-xs ${
                  isSelected ? "text-[#DFC278]" : "text-[#8E96AB]"
                }`}
              >
                {num}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-[#F3F4F6]">
                  {problem.title}
                </span>
                <span className="mt-0.5 block truncate text-xs text-[#8E96AB]">
                  {problem.topic}
                </span>
              </span>
              <span
                aria-label={isSolved ? "Solved" : "Unsolved"}
                title={isSolved ? "Solved" : "Unsolved"}
                className={`mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[10px] ${
                  isSolved
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-400"
                    : "border-[#232736] bg-transparent text-transparent"
                }`}
              >
                ✓
              </span>
            </button>
          );
        })}
      </nav>

      <div className="mt-auto border-t border-[#232736] px-4 py-3">
        {user ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-mono text-[10px] tracking-[0.14em] text-[#8E96AB] uppercase">
                Signed in
              </p>
              <p
                className="truncate text-xs font-medium text-[#F3F4F6]"
                title={
                  secondaryEmail
                    ? `${displayName} (${secondaryEmail})`
                    : user.email ?? displayName
                }
              >
                {displayName}
              </p>
              {secondaryEmail && (
                <p
                  className="truncate text-[11px] text-[#8E96AB]"
                  title={secondaryEmail}
                >
                  {secondaryEmail}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-lg border-0 bg-[#D8DBE0] px-3 text-xs font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
            >
              Sign out
            </button>
          </div>
        ) : (
          <Link
            href="/signin"
            className="flex min-h-[44px] w-full items-center justify-center rounded-lg border-0 bg-[#D8DBE0] px-3 text-xs font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
          >
            Sign in
          </Link>
        )}
      </div>
    </aside>
  );
}
