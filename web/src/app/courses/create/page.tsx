import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CreateCoursePage } from "@/components/CreateCoursePage";
import { buildOnboardingRedirect } from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Create Course · AutoMATA",
  description:
    "Create a new course on AutoMATA with a thumbnail, description, and difficulty level.",
};

interface CreateCourseRoutePageProps {
  searchParams?: Promise<{ from?: string | string[] }>;
}

export default async function CreateCourseRoutePage({
  searchParams,
}: CreateCourseRoutePageProps) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/signin?next=%2Fcourses%2Fcreate");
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
    redirect("/signin?next=%2Fcourses%2Fcreate");
  }

  const onboardingCompleted = await getUserOnboardingCompleted(supabase, userId);
  if (!onboardingCompleted) {
    redirect(buildOnboardingRedirect("/courses/create"));
  }

  const resolvedParams = searchParams ? await searchParams : undefined;
  const rawFrom = resolvedParams?.from;
  const from = Array.isArray(rawFrom) ? rawFrom[0] : rawFrom;
  const returnTo = from === "creator" ? "/creator" : "/dashboard";

  return <CreateCoursePage returnTo={returnTo} />;
}
