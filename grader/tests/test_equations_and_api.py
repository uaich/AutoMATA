"""Tests for equation equivalence and FastAPI /health, /grade, and CORS behavior."""

import pytest
from fastapi.testclient import TestClient

from app import equivalence
from app.engine import grade_submission
from app.main import app

client = TestClient(app)


@pytest.mark.parametrize(
    ("student", "expected", "should_match"),
    [
        (r"2x - 4y + 6z = 10", r"x - 2y + 3z = 5", True),
        (r"-x + 2y - 3z + 5 = 0", r"x - 2y + 3z = 5", True),
        (r"z = \frac{5 - x + 2y}{3}", r"x - 2y + 3z = 5", True),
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

    bad_cases = [("", "expression"), (r"\frac{1}{", "expression"), ("3x+2y", "equation")]
    for bad_latex, ans_type in bad_cases:
        bad = client.post(
            "/grade",
            json={"student_latex": bad_latex, "expected_latex": "x=1", "answer_type": ans_type},
        )
        assert bad.status_code == 200
        body = bad.json()
        assert body["correct"] is False and isinstance(body["error"], str) and body["error"]
