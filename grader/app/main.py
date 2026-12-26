"""FastAPI application exposing AutoMATA symbolic grading endpoints."""

from __future__ import annotations

import json
import os
from collections.abc import AsyncIterator, Sequence
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.engine import grade_submission
from app.equivalence import shutdown_simplify_pool
from app.schemas import GradeRequest, GradeResponse, HealthResponse

DEFAULT_ALLOWED_ORIGINS: tuple[str, ...] = (
    "http://localhost:3000",
    "http://127.0.0.1:3000",
)


def _normalize_origins(origins: Sequence[str]) -> list[str]:
    """Trim whitespace and trailing slashes, dropping blanks and duplicates."""
    normalized: list[str] = []
    seen: set[str] = set()
    for origin in origins:
        cleaned = origin.strip().rstrip("/")
        if not cleaned or cleaned in seen:
            continue
        seen.add(cleaned)
        normalized.append(cleaned)
    return normalized


def parse_allowed_origins(raw: str | None) -> list[str]:
    """Parse ALLOWED_ORIGINS from a comma-separated string or JSON array."""
    if not raw or not raw.strip():
        return []
    text = raw.strip()
    if text.startswith("["):
        try:
            decoded = json.loads(text)
        except json.JSONDecodeError:
            decoded = None
        if isinstance(decoded, list) and all(isinstance(item, str) for item in decoded):
            return _normalize_origins(decoded)
    return _normalize_origins(text.split(","))


def get_allowed_origins(raw: str | None = None) -> list[str]:
    """Resolve explicit CORS origins from deployment settings or local defaults."""
    env_value = os.getenv("ALLOWED_ORIGINS") if raw is None else raw
    parsed = parse_allowed_origins(env_value)
    if parsed:
        return parsed
    return list(DEFAULT_ALLOWED_ORIGINS)


def get_allowed_origin_regex(raw: str | None = None) -> str | None:
    """Resolve optional CORS origin regex from ALLOWED_ORIGIN_REGEX."""
    env_value = os.getenv("ALLOWED_ORIGIN_REGEX") if raw is None else raw
    if not env_value:
        return None
    cleaned = env_value.strip()
    return cleaned or None


def resolve_cors_settings(
    allowed_origins: Sequence[str] | None = None,
    allowed_origin_regex: str | None = None,
) -> tuple[list[str], str | None]:
    """Resolve effective (allow_origins, allow_origin_regex) for CORS middleware."""
    if allowed_origin_regex is None:
        resolved_regex = get_allowed_origin_regex()
    else:
        resolved_regex = allowed_origin_regex.strip() or None

    if allowed_origins is not None:
        resolved_origins = _normalize_origins(allowed_origins)
    else:
        parsed_env = parse_allowed_origins(os.getenv("ALLOWED_ORIGINS"))
        if parsed_env:
            resolved_origins = parsed_env
        elif resolved_regex is not None:
            resolved_origins = []
        else:
            resolved_origins = list(DEFAULT_ALLOWED_ORIGINS)

    return resolved_origins, resolved_regex


@asynccontextmanager
async def _lifespan(_app: FastAPI) -> AsyncIterator[None]:
    try:
        yield
    finally:
        shutdown_simplify_pool()


def create_app(
    allowed_origins: Sequence[str] | None = None,
    allowed_origin_regex: str | None = None,
) -> FastAPI:
    """Create and configure the AutoMATA FastAPI application."""
    resolved_origins, resolved_regex = resolve_cors_settings(
        allowed_origins=allowed_origins,
        allowed_origin_regex=allowed_origin_regex,
    )

    application = FastAPI(
        title="AutoMATA Grader API",
        description="SymPy-powered symbolic math grading API for Purdue MA 261.",
        version="0.1.0",
        lifespan=_lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=resolved_origins,
        allow_origin_regex=resolved_regex,
        allow_credentials="*" not in resolved_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.get("/health", response_model=HealthResponse)
    def health_check() -> HealthResponse:
        """Return service liveness status."""
        return HealthResponse(status="ok")

    @application.post("/grade", response_model=GradeResponse)
    def grade(payload: GradeRequest) -> GradeResponse:
        """Grade a student's LaTeX submission against expected LaTeX."""
        return grade_submission(
            student_latex=payload.student_latex,
            expected_latex=payload.expected_latex,
            answer_type=payload.answer_type,
        )

    return application


ALLOWED_ORIGINS, ALLOWED_ORIGIN_REGEX = resolve_cors_settings()
app = create_app(
    allowed_origins=ALLOWED_ORIGINS,
    allowed_origin_regex=ALLOWED_ORIGIN_REGEX,
)
