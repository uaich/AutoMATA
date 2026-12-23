"""FastAPI application exposing AutoMATA symbolic grading endpoints."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.engine import grade_submission
from app.schemas import GradeRequest, GradeResponse, HealthResponse

ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app = FastAPI(
    title="AutoMATA Grader API",
    description="SymPy-powered symbolic math grading API for Purdue MA 261.",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Return service liveness status."""
    return HealthResponse(status="ok")


@app.post("/grade", response_model=GradeResponse)
def grade(payload: GradeRequest) -> GradeResponse:
    """Grade a student's LaTeX submission against expected LaTeX."""
    return grade_submission(
        student_latex=payload.student_latex,
        expected_latex=payload.expected_latex,
        answer_type=payload.answer_type,
    )
