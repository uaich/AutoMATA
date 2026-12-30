import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  CreatorDashboardPage,
  type CreatorDashboardCourse,
} from "@/components/CreatorDashboardPage";
import { buildOnboardingRedirect } from "@/lib/route-protection";
import { getUserOnboardingCompleted } from "@/lib/supabase/onboarding-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Creator Dashboard · AutoMATA",
  description:
    "Manage and edit your authored courses on AutoMATA or add a new course.",
};

export default async function CreatorDashboardRoutePage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/signin?next=%2Fcreator");
  }

  let user = null;
  try {
    const { data } = await supabase.auth.getUser();
    user = data.user ?? null;
  } catch {
    user = null;
  }

  if (!user) {
    redirect("/signin?next=%2Fcreator");
  }

  const onboardingCompleted = await getUserOnboardingCompleted(supabase, user.id);
  if (!onboardingCompleted) {
    redirect(buildOnboardingRedirect("/creator"));
  }

  let courses: CreatorDashboardCourse[] = [];
  try {
    const { data: rows, error } = await supabase
      .from("courses")
      .select("id, title, description, difficulty, thumbnail_url, created_at")
      .eq("creator_id", user.id)
      .order("created_at", { ascending: false });

    if (!error && Array.isArray(rows)) {
      courses = rows
        .filter(
          (row): row is {
            id: string;
            title: string;
            description: string | null;
            difficulty: string | null;
            thumbnail_url: string | null;
            created_at: string | null;
          } => typeof row?.id === "string" && typeof row?.title === "string",
        )
        .map((row) => ({
          id: row.id,
          title: row.title,
          description: typeof row.description === "string" ? row.description : "",
          difficulty:
            typeof row.difficulty === "string" ? row.difficulty : "beginner",
          thumbnailUrl:
            typeof row.thumbnail_url === "string" ? row.thumbnail_url : null,
          createdAt:
            typeof row.created_at === "string" ? row.created_at : null,
        }));
    }
  } catch {
    // Non-fatal; users still see the Add course action and blank studio draft option.
  }

  return <CreatorDashboardPage courses={courses} />;
}
