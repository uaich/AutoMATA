import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PracticeRouteClient } from "@/components/PracticeRouteClient";
import { PracticeWorkspace } from "@/components/PracticeWorkspace";
import { PROBLEMS } from "@/data/problems";
import { buildOnboardingRedirect } from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface PracticePageProps {
  searchParams?: Promise<{ problem?: string | string[] }>;
}

export default async function PracticePage({ searchParams }: PracticePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawProblem = Array.isArray(resolvedSearchParams?.problem)
    ? resolvedSearchParams.problem[0]
    : resolvedSearchParams?.problem;
  const currentPath = rawProblem
    ? `/practice?${new URLSearchParams({ problem: rawProblem }).toString()}`
    : "/practice";

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect(`/signin?${new URLSearchParams({ next: currentPath }).toString()}`);
  }

  let userId: string | null = null;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    userId = user?.id ?? null;
  } catch {
    userId = null;
  }

  if (!userId) {
    redirect(`/signin?${new URLSearchParams({ next: currentPath }).toString()}`);
  }

  const onboardingCompleted = await getUserOnboardingCompleted(supabase, userId);
  if (!onboardingCompleted) {
    redirect(buildOnboardingRedirect(currentPath));
  }

  return (
    <Suspense fallback={<PracticeWorkspace problems={PROBLEMS} />}>
      <PracticeRouteClient problems={PROBLEMS} />
    </Suspense>
  );
}
