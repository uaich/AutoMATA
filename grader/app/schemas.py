"""Pydantic request and response schemas for the AutoMATA grading API."""

from typing import Literal

from pydantic import BaseModel, Field

AnswerType = Literal["expression", "vector", "equation"]


class HealthResponse(BaseModel):
    """Response payload for GET /health."""

    status: Literal["ok"] = "ok"


class GradeRequest(BaseModel):
    """Request payload for POST /grade."""

    student_latex: str = Field(..., description="Raw LaTeX submitted by the student.")
    expected_latex: str = Field(..., description="Reference expected answer in LaTeX.")
    answer_type: AnswerType = Field(
        ...,
        description="Expected answer shape: expression, vector, or equation.",
    )


class GradeResponse(BaseModel):
    """Response payload for POST /grade."""

    correct: bool = Field(..., description="Whether the student answer matches expected.")
    parsed_student_latex: str = Field(
        default="",
        description="Canonical LaTeX rendered from SymPy's interpretation of student input.",
    )
    error: str | None = Field(
        default=None,
        description="Human-readable syntax or validation error if parsing failed.",
    )
