import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingPage } from "@/components/OnboardingPage";
import { sanitizePostAuthRedirect } from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Welcome · AutoMATA",
  description:
    "Answer 4 quick questions before starting Purdue MA 261 practice on AutoMATA.",
};

interface OnboardingRoutePageProps {
  searchParams?: Promise<{ next?: string | string[] }>;
}

export default async function OnboardingRoutePage({
  searchParams,
}: OnboardingRoutePageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const rawNext = Array.isArray(resolvedSearchParams?.next)
    ? resolvedSearchParams.next[0]
    : resolvedSearchParams?.next;
  const sanitizedNext = sanitizePostAuthRedirect(rawNext, "/dashboard");

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/signin?next=%2Fonboarding");
  }

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    const signInNext =
      sanitizedNext !== "/dashboard" ? sanitizedNext : "/onboarding";
    redirect(`/signin?${new URLSearchParams({ next: signInNext }).toString()}`);
  }

  const onboardingCompleted = await getUserOnboardingCompleted(supabase, user.id);
  if (onboardingCompleted) {
    redirect(sanitizedNext);
  }

  const metadataName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : "";

  return (
    <OnboardingPage
      nextPath={sanitizedNext}
      initialName={metadataName.trim()}
      userEmail={user.email ?? undefined}
    />
  );
}
