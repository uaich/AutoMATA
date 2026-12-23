"use client";

import type { ReactNode } from "react";

interface CollapsiblePanelProps {
  title: string;
  subtitle?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function CollapsiblePanel({
  title,
  subtitle,
  open,
  onToggle,
  children,
}: CollapsiblePanelProps) {
  return (
    <section className="rounded-xl border border-[#232736] bg-[#11131A]">
      <button
        type="button"
        aria-expanded={open}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left transition-colors hover:bg-[#161923]/60"
      >
        <div>
          <span className="text-sm font-medium text-[#F3F4F6]">{title}</span>
          {subtitle && <span className="ml-2.5 text-xs text-[#8E96AB]">{subtitle}</span>}
        </div>
        <span
          aria-hidden="true"
          className={`font-mono text-xs text-[#C8A85A] transition-transform duration-150 ${
            open ? "rotate-90" : ""
          }`}
        >
          ▸
        </span>
      </button>
      {open && (
        <div className="border-t border-[#232736] px-5 py-4 text-sm text-[#F3F4F6]">
          {children}
        </div>
      )}
    </section>
  );
}
