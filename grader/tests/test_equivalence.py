"""Tests for expression equivalence, numerical fallback, and vector grading."""

import pytest

from app import equivalence
from app.engine import grade_submission


@pytest.mark.parametrize(
    ("student", "expected", "should_match"),
    [
        (r"\sin^2(x) + \cos^2(x)", r"1", True),
        (r"(x + 1)^2 - 1", r"x^2 + 2x", True),
        (r"e^{2x}", r"\exp(2x)", True),
        (r"\frac{10}{\sqrt{6}}", r"\frac{5\sqrt{6}}{3}", True),
        (r"x^2 + 1", r"x^2 + 2", False),
        (r"\sin(x)", r"\cos(x)", False),
    ],
)
def test_expression_equivalence(student: str, expected: str, should_match: bool) -> None:
    res = grade_submission(student, expected, "expression")
    assert res.error is None
    assert res.correct is should_match
    assert res.parsed_student_latex != ""


def test_numerical_random_point_fallback(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(equivalence, "_safe_simplify", lambda _expr: None)
    assert grade_submission(r"\sqrt{x} + \ln(x)", r"x^{1/2} + \ln(x)", "expression").correct
    assert grade_submission(r"\frac{x^2 - 1}{x - 1}", r"x + 1", "expression").correct
    assert grade_submission(r"\frac{10}{\sqrt{6}}", r"\frac{5\sqrt{6}}{3}", "expression").correct
    assert not grade_submission(r"\sqrt{x} + 1", r"\sqrt{x} + 2", "expression").correct


def test_vector_grading_and_dimension_mismatch() -> None:
    ok = grade_submission(
        r"<\frac{2}{\sqrt{2}}, 3\cdot 1, \sin^2(x) + \cos^2(x)>",
        r"\langle \sqrt{2}, 3, 1 \rangle",
        "vector",
    )
    assert ok.correct and ok.error is None
    assert ok.parsed_student_latex.startswith(r"\left\langle")

    wrong = grade_submission(
        r"\langle 16, -3, -12 \rangle", r"\langle 16, 3, -12 \rangle", "vector"
    )
    assert not wrong.correct and wrong.error is None

    mismatch = grade_submission(r"<1, 2>", r"\langle 1, 2, 3 \rangle", "vector")
    assert not mismatch.correct
    assert mismatch.error is not None and "3-component" in mismatch.error
    assert mismatch.parsed_student_latex == r"\left\langle 1, 2 \right\rangle"
