import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { CourseCreatorPage } from "@/components/CourseCreatorPage";
import type { CreatorCourseSummary } from "@/lib/course-creator";
import { buildOnboardingRedirect } from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Course Creator · AutoMATA",
  description:
    "Plan intended learners, curriculum, pricing, and automations for your AutoMATA course.",
};

interface CreatorStudioRoutePageProps {
  searchParams?: Promise<{ course?: string | string[] }>;
}

export default async function CreatorStudioRoutePage({
  searchParams,
}: CreatorStudioRoutePageProps) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/signin?next=%2Fcreator%2Fstudio");
  }

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    redirect("/signin?next=%2Fcreator%2Fstudio");
  }

  const onboardingCompleted = await getUserOnboardingCompleted(supabase, user.id);
  if (!onboardingCompleted) {
    redirect(buildOnboardingRedirect("/creator/studio"));
  }

  const resolvedParams = searchParams ? await searchParams : undefined;
  const rawCourse = resolvedParams?.course;
  const initialCourseId = Array.isArray(rawCourse) ? rawCourse[0] : rawCourse;

  let initialCourses: CreatorCourseSummary[] = [];
  try {
    const { data: rows, error } = await supabase
      .from("courses")
      .select("id, title, description, difficulty")
      .eq("creator_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(rows)) {
      initialCourses = rows
        .filter(
          (row): row is CreatorCourseSummary =>
            typeof row?.id === "string" && typeof row?.title === "string",
        )
        .map((row) => ({
          id: row.id,
          title: row.title,
          description: typeof row.description === "string" ? row.description : "",
          difficulty:
            typeof row.difficulty === "string" ? row.difficulty : "beginner",
        }));
    }
  } catch {
    // Non-fatal; users can still plan a blank draft locally.
  }

  return (
    <CourseCreatorPage
      userId={user.id}
      initialCourses={initialCourses}
      initialCourseId={initialCourseId}
    />
  );
}
