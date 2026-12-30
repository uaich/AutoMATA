import type { CoursePreviewKind } from "@/data/courses";

interface CourseThumbnailProps {
  previewKind: CoursePreviewKind;
  code: string;
  statusLabel: string;
  isLive: boolean;
  thumbnailUrl?: string | null;
  title?: string;
}

function CalcGradientArt() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0F1219] p-4">
      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        {/* Subtle coordinate axes */}
        <path d="M24 90h272" stroke="#232838" strokeWidth="1" />
        <path d="M160 18v144" stroke="#232838" strokeWidth="1" />
        {/* Elliptic level curves */}
        <ellipse cx="160" cy="90" rx="116" ry="60" stroke="#2B3246" strokeWidth="1.2" />
        <ellipse cx="160" cy="90" rx="86" ry="44" stroke="#364059" strokeWidth="1.2" />
        <ellipse cx="160" cy="90" rx="56" ry="29" stroke="#535D76" strokeWidth="1.2" />
        <ellipse cx="160" cy="90" rx="28" ry="14" stroke="#C8A85A" strokeOpacity="0.55" strokeWidth="1.2" />
        {/* Gradient vector arrow normal to contour */}
        <path d="M198 70l36-20" stroke="#C8A85A" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M225 49l9 1-4 8" stroke="#C8A85A" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="198" cy="70" r="3" fill="#DFC278" />
      </svg>
      <div className="relative flex h-full items-end">
        <span className="font-mono text-xs text-[#DFC278]">∇f(x, y, z)</span>
      </div>
    </div>
  );
}

function CalcIntegralArt() {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0F1219] p-4">
      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        {/* Grid lines */}
        <path d="M60 30v120M115 30v120M170 30v120M225 30v120M280 30v120" stroke="#1E2331" strokeWidth="1" />
        <path d="M40 135h250M40 100h250M40 65h250" stroke="#1E2331" strokeWidth="1" />
        {/* Shaded Type I region under x = sqrt(y) => y = x^2 */}
        <path
          d="M60 135 L220 135 L220 45 Q140 120 60 135 Z"
          fill="#C8A85A"
          fillOpacity="0.16"
        />
        <path
          d="M60 135 Q140 120 220 45"
          stroke="#DFC278"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path d="M220 45v90" stroke="#9DA3B2" strokeWidth="1.2" strokeDasharray="4 4" />
        <path d="M52 135h230" stroke="#4B5368" strokeWidth="1.2" />
        <path d="M60 28v116" stroke="#4B5368" strokeWidth="1.2" />
      </svg>
      <div className="relative flex h-full items-end">
        <span className="font-mono text-xs text-[#DFC278]">∬ e^(x³) dx dy</span>
      </div>
    </div>
  );
}

function CustomCourseFallbackArt({ label }: { label: string }) {
  return (
    <div className="relative flex h-full w-full items-end bg-[#0F1219] p-4">
      <svg
        aria-hidden="true"
        viewBox="0 0 320 180"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        <path d="M36 144h248" stroke="#232838" strokeWidth="1" />
        <path d="M36 108h248" stroke="#1D2230" strokeWidth="1" />
        <path d="M36 72h248" stroke="#1D2230" strokeWidth="1" />
        <rect x="40" y="54" width="68" height="44" rx="8" stroke="#364059" strokeWidth="1.2" />
        <path d="M126 66h120" stroke="#364059" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M126 84h84" stroke="#2A3144" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="74" cy="76" r="10" stroke="#C8A85A" strokeOpacity="0.6" strokeWidth="1.2" />
      </svg>
      <span className="relative truncate font-mono text-xs text-[#DFC278]">
        {label}
      </span>
    </div>
  );
}

function CodePlate({ lines }: { lines: readonly string[] }) {
  return (
    <div className="flex h-full w-full items-end bg-[#0F1219] px-4 pt-9 pb-3">
      <pre className="m-0 w-full overflow-hidden font-mono text-[10.5px] leading-[1.5] text-[#B8BECB]">
        <code>
          {lines.map((line, index) => (
            <span
              key={index}
              className={`block truncate ${index === 0 ? "text-[#F5F1E8]" : "text-[#8E96AB]"}`}
            >
              {line}
            </span>
          ))}
        </code>
      </pre>
    </div>
  );
}

const CODE_SNIPPETS: Record<
  Exclude<CoursePreviewKind, "calc-gradient" | "calc-integral" | "custom">,
  readonly string[]
> = {
  "java-oop": [
    "public class Vector3D {",
    "  private final double x, y, z;",
    "  public double dot(Vector3D v) {",
    "    return x*v.x + y*v.y + z*v.z;",
    "  }",
  ],
  "java-ds": [
    "final class Node<E> {",
    "  final E value;",
    "  Node<E> next;",
    "  Node(E v, Node<E> n) { ... }",
    "}",
  ],
  "python-core": [
    "def summarize(scores: list[int]):",
    "    passed = [s for s in scores",
    "              if s >= 70]",
    "    return len(passed), sum(scores)",
    "",
  ],
  "python-sympy": [
    "import sympy as sp",
    "s, t = sp.symbols('s t')",
    "z = sp.exp(2*s*t - (s + t)**2)",
    "sp.simplify(sp.diff(z, s))",
    "# -> -2*s*exp(-s**2 - t**2)",
  ],
  "python-numpy": [
    "import numpy as np",
    "A = np.array([[4, 1],",
    "              [2, 3]])",
    "vals, vecs = np.linalg.eig(A)",
    "# eigenvalues: [5., 2.]",
  ],
  "python-async": [
    "async def grade(req: GradeRequest):",
    "    parsed = parse_latex(req.latex)",
    "    ok = is_equivalent(parsed, ref)",
    "    return {'correct': ok}",
    "",
  ],
};

export function CourseThumbnail({
  previewKind,
  code,
  statusLabel,
  isLive,
  thumbnailUrl,
  title,
}: CourseThumbnailProps) {
  const hasCustomImage = typeof thumbnailUrl === "string" && thumbnailUrl.length > 0;

  return (
    <div className="relative aspect-[16/10] min-h-[148px] w-full overflow-hidden bg-[#0F1219]">
      {hasCustomImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumbnailUrl}
          alt={title ? `${title} thumbnail` : "Course thumbnail"}
          className="h-full w-full object-cover object-center"
        />
      ) : previewKind === "calc-gradient" ? (
        <CalcGradientArt />
      ) : previewKind === "calc-integral" ? (
        <CalcIntegralArt />
      ) : previewKind === "custom" ? (
        <CustomCourseFallbackArt label={title ?? "Community Course"} />
      ) : (
        <CodePlate lines={CODE_SNIPPETS[previewKind]} />
      )}

      <div className="pointer-events-none absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
        <span
          className={`font-mono text-[10px] tracking-[0.14em] uppercase ${
            hasCustomImage
              ? "rounded bg-[#090A0E]/80 px-2 py-0.5 text-[#F5F1E8]"
              : "text-[#9DA3B2]"
          }`}
        >
          {code}
        </span>
        <span
          className={`font-mono text-[10px] tracking-[0.12em] uppercase ${
            hasCustomImage
              ? "rounded bg-[#090A0E]/80 px-2 py-0.5 text-[#DFC278]"
              : isLive
                ? "text-[#DFC278]"
                : "text-[#6F778D]"
          }`}
        >
          {statusLabel}
        </span>
      </div>
    </div>
  );
}
