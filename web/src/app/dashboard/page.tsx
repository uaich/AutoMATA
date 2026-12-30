import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardPage } from "@/components/DashboardPage";
import type { Course } from "@/data/courses";
import { PROBLEMS } from "@/data/problems";
import {
  mapCreatedCourseToCatalogCourse,
  type CreatedCourseRecord,
} from "@/lib/create-course";
import { buildOnboardingRedirect } from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard · AutoMATA",
  description:
    "Browse your AutoMATA courses including Purdue MA 261 Multivariate Calculus, Java Programming, and Python Programming.",
};

export default async function DashboardRoutePage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/signin?next=%2Fdashboard");
  }

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    redirect("/signin?next=%2Fdashboard");
  }

  const onboardingCompleted = await getUserOnboardingCompleted(supabase, user.id);
  if (!onboardingCompleted) {
    redirect(buildOnboardingRedirect("/dashboard"));
  }

  let fullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";

  if (!fullName) {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();
      if (typeof profile?.full_name === "string") {
        fullName = profile.full_name.trim();
      }
    } catch {
      // Non-fatal; fall back to email in greeting.
    }
  }

  let createdCourses: Course[] = [];
  try {
    const { data: rows, error } = await supabase
      .from("courses")
      .select(
        "id, creator_id, creator_name, title, description, difficulty, thumbnail_path, thumbnail_url, created_at",
      )
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(rows)) {
      createdCourses = rows.map((row) =>
        mapCreatedCourseToCatalogCourse(row as CreatedCourseRecord),
      );
    }
  } catch {
    // Non-fatal; built-in catalog remains accessible.
  }

  return (
    <DashboardPage
      userFullName={fullName || undefined}
      userEmail={user.email ?? undefined}
      totalMa261Problems={PROBLEMS.length}
      createdCourses={createdCourses}
    />
  );
}
