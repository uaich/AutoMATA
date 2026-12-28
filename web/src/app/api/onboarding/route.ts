import { NextResponse, type NextRequest } from "next/server";
import {
  hasCompletedOnboarding,
  validateOnboardingAnswers,
} from "@/lib/onboarding";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to continue.",
      },
      { status: 503 },
    );
  }

  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error) {
      user = data.user ?? null;
    }
  } catch {
    user = null;
  }

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name, onboarding_completed_at")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json(
      { error: "Could not load your onboarding status. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      completed: hasCompletedOnboarding(profile),
      profile: profile
        ? {
            fullName: profile.full_name ?? null,
            onboardingCompletedAt: profile.onboarding_completed_at ?? null,
          }
        : null,
    },
    { status: 200 },
  );
}

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase authentication is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to continue.",
      },
      { status: 503 },
    );
  }

  let user = null;
  try {
    const { data, error } = await supabase.auth.getUser();
    if (!error) {
      user = data.user ?? null;
    }
  } catch {
    user = null;
  }

  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", field: null },
      { status: 400 },
    );
  }

  const validation = validateOnboardingAnswers(payload);
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error, field: validation.field },
      { status: 400 },
    );
  }

  const now = new Date().toISOString();
  const rawAccountType = user.user_metadata?.account_type;
  const accountType =
    typeof rawAccountType === "string" && rawAccountType.trim().length > 0
      ? rawAccountType.trim()
      : "guest";

  const { error: upsertError } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      email: user.email ?? "",
      account_type: accountType,
      full_name: validation.data.fullName,
      hopes_and_why: validation.data.hopesAndWhy,
      aspiration: validation.data.aspiration,
      aspiration_why: validation.data.aspirationWhy,
      onboarding_completed_at: now,
      updated_at: now,
    },
    { onConflict: "id" },
  );

  if (upsertError) {
    return NextResponse.json(
      { error: "Could not save your onboarding answers. Please try again." },
      { status: 500 },
    );
  }

  // Best-effort sync to auth user metadata so the user's name is immediately
  // visible in client components (e.g. Sidebar) without blocking onboarding.
  try {
    await supabase.auth.updateUser({
      data: { full_name: validation.data.fullName },
    });
  } catch {
    // Ignore metadata sync errors after public.profiles upsert succeeded.
  }

  return NextResponse.json(
    {
      ok: true,
      profile: {
        fullName: validation.data.fullName,
        onboardingCompletedAt: now,
      },
    },
    { status: 200 },
  );
}
