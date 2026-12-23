# AutoMATA — Iteration 1 Summary

AutoMATA is a full-stack symbolic mathematics practice platform built for **Purdue MA 261 (Multivariate Calculus)**. Students enter expressions, vectors, and equations in a live MathLive editor and receive instant symbolic equivalence feedback rendered with KaTeX from a Python FastAPI + SymPy grading backend.

---

## Monorepo Architecture

```text
AutoMATA/
├── grader/   # Python FastAPI + SymPy + Lark symbolic grading API (uv)
├── web/      # Next.js 15 App Router + TypeScript + Tailwind CSS v4 frontend
├── README.md # Local run instructions, API example, and verification commands
└── SUMMARY.md
```

### Backend (`/grader`)

Managed with `uv` (`Python >= 3.11`, FastAPI, SymPy, Lark, Uvicorn; dev tools: `pytest`, `httpx`, `ruff`):

- **`app/main.py`**: FastAPI service exposing `GET /health` and `POST /grade` with CORS enabled for `http://localhost:3000` and `http://127.0.0.1:3000`.
- **`app/schemas.py`**: Pydantic v2 request/response contracts (`HealthResponse`, `GradeRequest`, `GradeResponse`, `AnswerType = Literal["expression", "vector", "equation"]`).
- **`app/normalizer.py`**: MathLive-to-SymPy normalization pipeline stripping formatting macros (`\left`/`\right`, `\displaystyle`, `\placeholder`, spacing), mapping constants/operators (`\exponentialE` → `e`, `\cdot`/`\times` → `*`, `\pi` placeholder), rewriting `\func^k(x)` and inverse trig powers, inserting explicit multiplication boundaries for SymPy's Lark parser, and splitting vector (`<...>` / `\langle...\rangle`) and equation (`=`) inputs.
- **`app/parser.py`**: SymPy Lark LaTeX parser (`parse_latex(..., backend="lark")`) with ambiguity-tree disambiguation (`_candidate_score`) and constant substitution (`e` → `sp.E`, `automataPi` → `sp.pi`).
- **`app/equivalence.py`**: Two-stage equivalence engine combining timeout-guarded `sympy.simplify` (2.0s worker pool) with deterministic domain-aware numerical sampling fallback (8 valid real samples, `1e-6` tolerance) for expressions, plus non-zero constant-multiple equivalence for equations (rejecting degenerate identities like `0 = 0`).
- **`app/engine.py`**: Dispatches `expression`, `vector`, and `equation` grading, returns canonical SymPy-rendered LaTeX (`parsed_student_latex`), and catches syntax/dimension errors gracefully without HTTP 500s.

### Frontend (`/web`)

Built with Next.js `15.5.31` (App Router), React `19.1.0`, TypeScript 5, Tailwind CSS v4, KaTeX, MathLive, and Vitest:

- **`src/app/`**: `layout.tsx`, `page.tsx`, and `globals.css` implementing an obsidian/gold dark theme inspired by Purdue branding, KaTeX stylesheet integration, MathLive custom-element styling, keyboard focus styles, and `prefers-reduced-motion` support.
- **`src/data/problems.ts` & `src/types/problem.ts`**: 5 seeded MA 261 problems covering partial derivatives, gradients, tangent planes, double integrals, and directional derivatives, each with hints and step-by-step KaTeX solution derivations.
- **`src/lib/grader.ts`**: Typed `/grade` API client (`NEXT_PUBLIC_GRADER_URL`, defaulting to `http://localhost:8000`) with graceful HTTP/offline error handling and hydration-safe `localStorage` persistence (`automata:ma261:solved:v1`).
- **`src/components/`**:
  - `PracticeWorkspace.tsx`: Top-level state orchestrator (problem selection, per-problem drafts, grading results, solved progress, collapsible hints/solutions).
  - `Sidebar.tsx`: Responsive navigation rail with Purdue MA 261 solved progress bar and status badges.
  - `ProblemCard.tsx`: Problem metadata header, answer-format badge, and display-mode KaTeX statement.
  - `AnswerPanel.tsx`, `MathInput.tsx`, `MathInputField.tsx`, `QuickInsertBar.tsx`: SSR-safe dynamic MathLive editor (`ssr: false`) with cursor-safe sync, `Ctrl/⌘ + Enter` submission, and LaTeX quick-insert helpers.
  - `FeedbackSection.tsx`, `CollapsiblePanel.tsx`, `KatexRenderer.tsx`: Accessible feedback banner with SymPy parsed-LaTeX preview, collapsible hints/solutions, and strict KaTeX rendering.
- **`next.config.ts`**: Configures `experimental: { cpus: 2 }` to bound build worker spawning safely on high-core hosts with restricted `ulimit -u`.

---

## Five Verified Purdue MA 261 Problems

All 5 problems in `web/src/data/problems.ts` were symbolically derived and cross-verified with SymPy in `grader/tests/test_seed_problems.py`, validated for strict KaTeX rendering in `web/src/data/problems.test.ts`, and exercised live against `POST /grade`:

| # | ID | Title | Topic | Type | Expected LaTeX | Verified Equivalents / Cases |
|---|---|-------|-------|------|----------------|------------------------------|
| 01 | `ma261-01-chain-rule` | Multivariable Chain Rule | Partial Derivatives & Chain Rule | `expression` | `-2s e^{-s^2 - t^2}` | `(2t - 2(s + t))e^{2st - (s + t)^2}`, `-2s \cdot \exponentialE^{-s^2 - t^2}\,`; rejects `2s e^{-s^2 - t^2}` |
| 02 | `ma261-02-gradient-vector` | Gradient Vector at a Point | Gradient & Partial Derivatives | `vector` | `\langle 16, 3, -12 \rangle` | `<12 + 4, 4 - 1, -12 + \ln(1)>`, `\left\langle 16,\; 3,\; -12 \right\rangle`; rejects wrong sign & 2D dimension mismatch |
| 03 | `ma261-03-tangent-plane` | Tangent Plane to an Implicit Surface | Tangent Planes & Linear Approximation | `equation` | `3x - 2y + 5z = 9` | `6(x - 2) - 4(y - 1) + 10(z - 1) = 0`, `z = \frac{9 - 3x + 2y}{5}`, MathLive `\displaystyle`/`\left...\right`; rejects wrong constant & `0 = 0` |
| 04 | `ma261-04-double-integral` | Double Integral via Order Reversal | Double Integrals over General Regions | `expression` | `\frac{e^8 - 1}{3}` | `\frac{1}{3}(e^8 - 1)`, `\dfrac{1}{3}\left(\exponentialE^8 - 1\right)`; rejects `\frac{e^8}{3}` |
| 05 | `ma261-05-directional-derivative` | Directional Derivative (Non-Unit Vector) | Directional Derivatives & Gradients | `expression` | `\frac{5\sqrt{6}}{3}` | `\frac{10}{\sqrt{6}}`, `\dfrac{5\cdot\sqrt6}{3}`; rejects unnormalized `10` |

---

## Final Build Fixes Resolved

1. **Zero-warning MathLive client import (`70501bd`)**: Replaced the named `import { MathfieldElement } from "mathlive"` (which triggered a webpack warning under Next.js's Node SSR export condition `mathlive-ssr.min.mjs`) with side-effect `import "mathlive"` + `import type { MathfieldElement } from "mathlive"`, resolving the constructor at runtime via `window.customElements.get("math-field")` / `globalThis.MathfieldElement`. Confirmed MathLive is bundled in client chunks with zero build warnings.
2. **Bounded Next.js build workers (`0e7e49d`)**: Added `experimental: { cpus: 2 }` to `web/next.config.ts` so `next build` avoids spawning excessive Node worker processes (`EAGAIN` under `ulimit -u 512` on high-core hosts).

---

## Verification, Build, and Live Smoke-Test Results

### Static Analysis, Unit Tests, and Production Build

| Suite | Command | Result |
|-------|---------|--------|
| Grader Lint | `cd grader && taskset -c 0-3 uv run ruff check .` | **PASSED** (`All checks passed!`) |
| Grader Tests | `cd grader && taskset -c 0-3 uv run pytest -v` | **PASSED** (`28 passed` in `22.29s`) |
| Web Typecheck | `cd web && taskset -c 0-3 npx tsc --noEmit` | **PASSED** (`0 errors`) |
| Web Lint | `cd web && taskset -c 0-3 npm run lint` | **PASSED** (`0 errors, 0 warnings`) |
| Web Unit Tests | `cd web && taskset -c 0-3 npm test` | **PASSED** (`5 passed` across `2` test files) |
| Web Production Build | `cd web && UV_THREADPOOL_SIZE=2 taskset -c 0-1 npm run build` | **PASSED** (exit `0`, zero webpack warnings, `5/5` static pages, `/` First Load JS `185 kB`) |

### Live End-to-End Smoke Test

Executed against temporary live instances on free loopback ports (`uvicorn` on `127.0.0.1:57423`, `next start` on `127.0.0.1:42715`):

- **Next.js SSR (`GET /`)**: HTTP `200` (`28,214` bytes SSR HTML containing `AutoMATA`, `Purdue MA 261`, `Multivariable Chain Rule`, and rendered KaTeX markup; zero server-side error markers).
- **Grader Liveness (`GET /health`)**: HTTP `200` → `{"status": "ok"}`.
- **CORS Preflight (`OPTIONS /grade`, `Origin: http://localhost:3000`)**: HTTP `200` with `Access-Control-Allow-Origin: http://localhost:3000` and `POST` in `Access-Control-Allow-Methods`.
- **Live Grading (`POST /grade`)**: **25/25 cases passed** across all 5 MA 261 problems (exact answers, unsimplified algebraic/scaled equivalents, MathLive LaTeX quirks, wrong answers, 2D/3D vector dimension mismatch, degenerate `0 = 0`, empty input, and malformed LaTeX).
- **Process Cleanup**: Both background servers terminated cleanly; `ps` confirmed zero lingering `uvicorn` or `next` processes.

---

## Git Commit & Push History

Repository: `origin` (`git@github.com:uaich/AutoMATA.git`), branch `main` — **39 total commits** pushed with `0` unpushed commits remaining:

- **Bootstrap & Backend Grader (`ebb893b`..`c4ad51e`, 16 commits)**: Root `.gitignore`, `uv` FastAPI/SymPy/Lark project setup, Pydantic schemas, MathLive normalizer, Lark parser with ambiguity resolution, symbolic/numerical equivalence engine, vector/equation grading, FastAPI CORS endpoints, and 27 core grader unit/API tests.
- **Frontend Scaffold, Seed Data & SymPy Seed Verification (`b09f701`..`561a784`, 14 commits)**: Next.js 15 + KaTeX + MathLive + Vitest scaffold, grader client & `localStorage` persistence, 5 seeded MA 261 problems + SymPy cross-verification test (`bf18cd7`), obsidian/gold theme, KaTeX/MathLive components, Sidebar, FeedbackSection, CollapsiblePanel, and ProblemCard (previously pushed to `origin/main` at `561a784`).
- **Workspace Completion, Frontend Tests, Build Fixes & Documentation (`aaf0217`..`HEAD`, 9 commits)**:
  - `aaf0217` `feat(web): add AnswerPanel with MathInput, quick-insert, and submit actions`
  - `f8fb30c` `feat(web): add PracticeWorkspace orchestrating grading, storage, and panels`
  - `7d8651b` `feat(web): render AutoMATA PracticeWorkspace on root page`
  - `d8dcfc0` `test(web): verify seeded MA 261 problem schema and strict KaTeX rendering`
  - `501891d` `test(web): add Vitest unit tests for grader API client and storage`
  - `5f678f7` `docs: add root README with monorepo layout, run commands, and API example`
  - `70501bd` `fix(web): resolve MathLive MathfieldElement via customElements to avoid SSR warning`
  - `0e7e49d` `chore(web): cap Next.js experimental build worker cpus to 2`
  - Final commit: `docs: add SUMMARY.md with architecture, verification, smoke tests, and commit history`
