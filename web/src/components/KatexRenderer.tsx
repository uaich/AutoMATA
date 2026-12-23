"use client";

import katex from "katex";
import { useMemo } from "react";

interface KatexRendererProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function KatexRenderer({
  latex,
  displayMode = false,
  className = "",
}: KatexRendererProps) {
  const html = useMemo(() => {
    if (!latex.trim()) return "";
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
        trust: false,
      });
    } catch {
      return "";
    }
  }, [latex, displayMode]);

  if (!html) {
    return <code className={`font-mono text-sm text-[#8E96AB] ${className}`}>{latex}</code>;
  }

  return (
    <span
      className={`${displayMode ? "block overflow-x-auto" : "inline-block"} ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
