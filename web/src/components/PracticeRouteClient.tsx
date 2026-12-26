"use client";

import { useSearchParams } from "next/navigation";
import type { Problem } from "@/types/problem";
import { PracticeWorkspace } from "./PracticeWorkspace";

interface PracticeRouteClientProps {
  problems: Problem[];
}

export function PracticeRouteClient({ problems }: PracticeRouteClientProps) {
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("problem") ?? undefined;
  return <PracticeWorkspace key={requestedId ?? "default"} problems={problems} initialProblemId={requestedId} />;
}
