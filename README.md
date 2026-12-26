# AutoMATA — Purdue MA 261 Multivariate Calculus Practice

AutoMATA is a symbolic mathematics practice application tailored for **Purdue MA 261 (Multivariate Calculus)**. Students enter mathematical expressions, vectors, and equations using a live MathLive editor and receive instant symbolic equivalence grading via a Python FastAPI + SymPy backend.

## Monorepo Layout

- `/grader` — Python FastAPI + SymPy symbolic grading API (managed with `uv`)
- `/web` — Next.js App Router + TypeScript + Tailwind CSS frontend (`katex`, `mathlive`, `vitest`)

## Prerequisites

- [uv](https://docs.astral.sh/uv/) (Python 3.11+)
- Node.js 20+ and npm

## Running Locally (Concurrent Terminals)

### 1. Start the Symbolic Grader API (`/grader`)

```bash
cd grader
uv sync
uv run uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Health check: `GET http://127.0.0.1:8000/health` → `{"status":"ok"}`

### 2. Start the Frontend Practice App (`/web`)

In a second terminal:

```bash
cd web
npm install
npm run dev
```

Open `http://localhost:3000`. To point the frontend at a custom grader URL, set `NEXT_PUBLIC_GRADER_URL` (defaults to `http://localhost:8000`).

### Deployment & CORS Configuration (`/grader`)

By default, the grader API allows local frontend origins (`http://localhost:3000` and `http://127.0.0.1:3000`). When deploying the frontend with `NEXT_PUBLIC_GRADER_URL`, configure allowed browser origins on the grader service via environment variables (see `grader/.env.example`):

- `ALLOWED_ORIGINS` — comma-separated list (or JSON array) of production frontend origins, e.g. `https://automata.example.com,https://staging.automata.example.com`
- `ALLOWED_ORIGIN_REGEX` — optional regex for preview origins, e.g. `^https://.*-automata\.vercel\.app$`

## Grading API Example

```bash
curl -s -X POST http://127.0.0.1:8000/grade \
  -H "Content-Type: application/json" \
  -d '{
    "student_latex": "6x - 4y + 10z = 18",
    "expected_latex": "3x - 2y + 5z = 9",
    "answer_type": "equation"
  }'
```

Response:

```json
{
  "correct": true,
  "parsed_student_latex": "6 x - 4 y + 10 z = 18",
  "error": null
}
```

## Running Tests & Verification

```bash
# Backend (/grader)
cd grader
uv run ruff check .
uv run pytest -v

# Frontend (/web)
cd web
npx tsc --noEmit
npm run lint
npm test
npm run build
```
