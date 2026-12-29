import type { SupabaseClient } from "@supabase/supabase-js";
import { hasCompletedOnboarding } from "@/lib/onboarding";

/**
 * Checks whether an authenticated user has completed first-time onboarding
 * by reading `public.profiles.onboarding_completed_at`.
 *
 * Behavior:
 * - Non-empty `onboarding_completed_at` -> `true`
 * - No query error and missing row or null/empty timestamp -> `false` (first-time user)
 * - Query error or unexpected exception (e.g. transient DB outage or an unapplied
 *   `20261228000000_add_profile_onboarding_fields.sql` migration) -> fails safe to
 *   `true` so already-authenticated users do not hit an HTTP 500 or an unsubmittable
 *   onboarding loop. Authentication itself remains fail-closed.
 */
export async function getUserOnboardingCompleted(
  supabase: SupabaseClient,
  userId: string,
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("onboarding_completed_at")
      .eq("id", userId)
      .maybeSingle();

    if (error) {
      console.error(
        "[AutoMATA] Failed to read onboarding status from public.profiles:",
        error.message,
      );
      return true;
    }

    return hasCompletedOnboarding(data);
  } catch (err) {
    console.error("[AutoMATA] Unexpected error reading onboarding status:", err);
    return true;
  }
}
