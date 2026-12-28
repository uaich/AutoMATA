import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PracticeRouteClient } from "@/components/PracticeRouteClient";
import { PracticeWorkspace } from "@/components/PracticeWorkspace";
import { PROBLEMS } from "@/data/problems";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PracticePage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/signin?next=%2Fpractice");
  }

  let isAuthenticated = false;
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    isAuthenticated = Boolean(user);
  } catch {
    isAuthenticated = false;
  }

  if (!isAuthenticated) {
    redirect("/signin?next=%2Fpractice");
  }

  return (
    <Suspense fallback={<PracticeWorkspace problems={PROBLEMS} />}>
      <PracticeRouteClient problems={PROBLEMS} />
    </Suspense>
  );
}
