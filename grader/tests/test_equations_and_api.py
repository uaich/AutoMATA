"""Tests for equation equivalence and FastAPI /health, /grade, and CORS behavior."""

import pytest
from fastapi.testclient import TestClient

from app import equivalence
from app.engine import grade_submission
from app.main import (
    DEFAULT_ALLOWED_ORIGINS,
    app,
    create_app,
    get_allowed_origins,
    parse_allowed_origins,
)

client = TestClient(app)


@pytest.mark.parametrize(
    ("student", "expected", "should_match"),
    [
        (r"2x - 4y + 6z = 10", r"x - 2y + 3z = 5", True),
        (r"-x + 2y - 3z + 5 = 0", r"x - 2y + 3z = 5", True),
        (r"z = \frac{5 - x + 2y}{3}", r"x - 2y + 3z = 5", True),
        (r"\log_2(x) = 3", r"\ln(x) = 3\ln(2)", True),
        (r"x + 2y + 3z = 5", r"x - 2y + 3z = 5", False),
        (r"x - 2y + 3z = 6", r"x - 2y + 3z = 5", False),
        (r"0 = 0", r"x - 2y + 3z = 5", False),
        (r"x - x = 0", r"x - 2y + 3z = 5", False),
    ],
)
def test_equation_equivalence(student: str, expected: str, should_match: bool) -> None:
    res = grade_submission(student, expected, "equation")
    assert res.error is None
    assert res.correct is should_match
    assert "=" in res.parsed_student_latex


def test_equation_numerical_constant_ratio_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(equivalence, "_safe_simplify", lambda _expr: None)
    assert grade_submission(r"6x - 4y + 10z = 18", r"3x - 2y + 5z = 9", "equation").correct
    assert not grade_submission(r"3x - 2y + 5z = 10", r"3x - 2y + 5z = 9", "equation").correct


def test_fastapi_health_grade_errors_and_cors() -> None:
    health = client.get("/health")
    assert health.status_code == 200 and health.json() == {"status": "ok"}

    ok = client.post(
        "/grade",
        headers={"Origin": "http://localhost:3000"},
        json={
            "student_latex": r"\left\langle 16, 3, -12 \right\rangle",
            "expected_latex": r"\langle 16, 3, -12 \rangle",
            "answer_type": "vector",
        },
    )
    assert ok.status_code == 200
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert ok.json()["correct"] is True

    disallowed = client.post(
        "/grade",
        headers={"Origin": "https://untrusted.example.com"},
        json={"student_latex": "x", "expected_latex": "x", "answer_type": "expression"},
    )
    assert disallowed.status_code == 200
    assert disallowed.headers.get("access-control-allow-origin") is None

    bad_cases = [("", "expression"), (r"\frac{1}{", "expression"), ("3x+2y", "equation")]
    for bad_latex, ans_type in bad_cases:
        bad = client.post(
            "/grade",
            json={"student_latex": bad_latex, "expected_latex": "x=1", "answer_type": ans_type},
        )
        assert bad.status_code == 200
        body = bad.json()
        assert body["correct"] is False and isinstance(body["error"], str) and body["error"]


def test_cors_origins_configured_from_deployment_env(monkeypatch: pytest.MonkeyPatch) -> None:
    assert parse_allowed_origins("https://app.example.com/, https://staging.example.com") == [
        "https://app.example.com",
        "https://staging.example.com",
    ]
    assert parse_allowed_origins('["https://prod.example.com/", "https://prod.example.com"]') == [
        "https://prod.example.com",
    ]
    assert get_allowed_origins("  ,  ") == list(DEFAULT_ALLOWED_ORIGINS)

    monkeypatch.setenv(
        "ALLOWED_ORIGINS",
        "https://automata.example.com/, https://staging.automata.example.com",
    )
    monkeypatch.delenv("ALLOWED_ORIGIN_REGEX", raising=False)

    prod_client = TestClient(create_app())

    preflight = prod_client.options(
        "/grade",
        headers={
            "Origin": "https://automata.example.com",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert preflight.status_code == 200
    assert preflight.headers.get("access-control-allow-origin") == "https://automata.example.com"
    assert preflight.headers.get("access-control-allow-credentials") == "true"

    staging = prod_client.post(
        "/grade",
        headers={"Origin": "https://staging.automata.example.com"},
        json={"student_latex": "2x", "expected_latex": "x+x", "answer_type": "expression"},
    )
    assert staging.status_code == 200
    assert (
        staging.headers.get("access-control-allow-origin")
        == "https://staging.automata.example.com"
    )
    assert staging.json()["correct"] is True

    blocked_localhost = prod_client.post(
        "/grade",
        headers={"Origin": "http://localhost:3000"},
        json={"student_latex": "x", "expected_latex": "x", "answer_type": "expression"},
    )
    assert blocked_localhost.headers.get("access-control-allow-origin") is None


def test_cors_origin_regex_and_wildcard_settings(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ALLOWED_ORIGINS", raising=False)
    monkeypatch.setenv("ALLOWED_ORIGIN_REGEX", r"^https://.*-automata\.vercel\.app$")

    regex_client = TestClient(create_app())
    preview = regex_client.get(
        "/health",
        headers={"Origin": "https://pr-42-automata.vercel.app"},
    )
    assert preview.status_code == 200
    assert preview.headers.get("access-control-allow-origin") == "https://pr-42-automata.vercel.app"

    rejected = regex_client.get(
        "/health",
        headers={"Origin": "https://evil.example.com"},
    )
    assert rejected.headers.get("access-control-allow-origin") is None

    monkeypatch.setenv("ALLOWED_ORIGINS", "*")
    monkeypatch.delenv("ALLOWED_ORIGIN_REGEX", raising=False)
    wildcard_client = TestClient(create_app())
    wildcard_res = wildcard_client.get(
        "/health",
        headers={"Origin": "https://any-frontend.example.com"},
    )
    assert wildcard_res.headers.get("access-control-allow-origin") == "*"
    assert wildcard_res.headers.get("access-control-allow-credentials") is None
