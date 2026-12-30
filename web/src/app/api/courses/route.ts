import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  COURSE_THUMBNAILS_BUCKET,
  getThumbnailExtension,
  isAllowedThumbnailMimeType,
  mapCreatedCourseToCatalogCourse,
  matchesImageSignature,
  validateCreateCourseInput,
  validateThumbnailFile,
  type CreatedCourseRecord,
} from "@/lib/create-course";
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

  const { data: rows, error: queryError } = await supabase
    .from("courses")
    .select(
      "id, creator_id, creator_name, title, description, difficulty, thumbnail_path, thumbnail_url, created_at",
    )
    .order("created_at", { ascending: false });

  if (queryError) {
    return NextResponse.json(
      { error: "Could not load courses. Please try again." },
      { status: 500 },
    );
  }

  const courses = (rows ?? []).map((row) =>
    mapCreatedCourseToCatalogCourse(row as CreatedCourseRecord),
  );

  return NextResponse.json({ courses }, { status: 200 });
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

  const contentType = request.headers.get("content-type") ?? "";
  let rawInput: Record<string, unknown> = {};
  let thumbnailFile: File | null = null;

  if (contentType.includes("multipart/form-data")) {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Invalid form submission.", field: null },
        { status: 400 },
      );
    }

    rawInput = {
      title: formData.get("title"),
      description: formData.get("description"),
      difficulty: formData.get("difficulty"),
      acknowledgedTerms: formData.get("acknowledgedTerms"),
    };

    const rawFile = formData.get("thumbnail");
    if (rawFile instanceof File && rawFile.size > 0) {
      thumbnailFile = rawFile;
    }
  } else {
    try {
      const json: unknown = await request.json();
      if (typeof json === "object" && json !== null) {
        rawInput = json as Record<string, unknown>;
      }
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body.", field: null },
        { status: 400 },
      );
    }
  }

  const validation = validateCreateCourseInput(rawInput);
  if (!validation.valid) {
    return NextResponse.json(
      { error: validation.error, field: validation.field },
      { status: 400 },
    );
  }

  let thumbnailBytes: Uint8Array | null = null;
  let thumbnailExtension: string | null = null;
  if (thumbnailFile) {
    const thumbValidation = validateThumbnailFile(thumbnailFile);
    if (!thumbValidation.valid) {
      return NextResponse.json(
        { error: thumbValidation.error, field: "thumbnail" },
        { status: 400 },
      );
    }

    thumbnailExtension = getThumbnailExtension(thumbnailFile.type);
    if (!thumbnailExtension || !isAllowedThumbnailMimeType(thumbnailFile.type)) {
      return NextResponse.json(
        { error: "Thumbnail must be a PNG, JPEG, or WebP image.", field: "thumbnail" },
        { status: 400 },
      );
    }

    const buffer = await thumbnailFile.arrayBuffer();
    thumbnailBytes = new Uint8Array(buffer);
    if (!matchesImageSignature(thumbnailBytes, thumbnailFile.type)) {
      return NextResponse.json(
        {
          error: "Thumbnail contents do not match the selected image format.",
          field: "thumbnail",
        },
        { status: 400 },
      );
    }
  }

  const courseId = crypto.randomUUID();
  let thumbnailPath: string | null = null;
  let thumbnailUrl: string | null = null;

  if (thumbnailFile && thumbnailBytes && thumbnailExtension) {
    thumbnailPath = `${user.id}/${courseId}.${thumbnailExtension}`;
    const { error: uploadError } = await supabase.storage
      .from(COURSE_THUMBNAILS_BUCKET)
      .upload(thumbnailPath, thumbnailBytes, {
        contentType: thumbnailFile.type,
        upsert: false,
      });

    if (uploadError) {
      console.error("[AutoMATA] Failed to upload course thumbnail:", uploadError.message);
      return NextResponse.json(
        {
          error: "Could not upload the course thumbnail. Please try again.",
          field: "thumbnail",
        },
        { status: 500 },
      );
    }

    const { data: publicUrlData } = supabase.storage
      .from(COURSE_THUMBNAILS_BUCKET)
      .getPublicUrl(thumbnailPath);
    thumbnailUrl = publicUrlData.publicUrl;
  }

  // Resolve creator display name from profiles -> user_metadata -> email -> fallback.
  let creatorName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : "";

  if (!creatorName) {
    try {
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .maybeSingle();
      if (typeof profile?.full_name === "string") {
        creatorName = profile.full_name.trim();
      }
    } catch {
      // Non-fatal; fall back below.
    }
  }

  if (!creatorName) {
    creatorName = user.email?.trim() || "AutoMATA Creator";
  }

  const { data: inserted, error: insertError } = await supabase
    .from("courses")
    .insert({
      id: courseId,
      creator_id: user.id,
      creator_name: creatorName,
      title: validation.data.title,
      description: validation.data.description,
      difficulty: validation.data.difficulty,
      thumbnail_path: thumbnailPath,
      thumbnail_url: thumbnailUrl,
      acknowledged_terms: true,
    })
    .select(
      "id, creator_id, creator_name, title, description, difficulty, thumbnail_path, thumbnail_url, created_at",
    )
    .single();

  if (insertError) {
    console.error("[AutoMATA] Failed to create course:", insertError.message);
    // Clean up orphaned thumbnail if DB insert failed.
    if (thumbnailPath) {
      try {
        await supabase.storage.from(COURSE_THUMBNAILS_BUCKET).remove([thumbnailPath]);
      } catch {
        // Ignore cleanup failures.
      }
    }
    return NextResponse.json(
      { error: "Could not save your course. Please try again." },
      { status: 500 },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      course: mapCreatedCourseToCatalogCourse(inserted as CreatedCourseRecord),
    },
    { status: 201 },
  );
}
