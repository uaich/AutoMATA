"""Top-level grading engine dispatching expression, vector, and equation checks."""

from __future__ import annotations

import sympy as sp

from app.equivalence import equations_equivalent, expressions_equivalent
from app.normalizer import split_equation, split_vector_components
from app.parser import LatexParseError, parse_latex_expr
from app.schemas import AnswerType, GradeResponse


def _grade_expression(student_latex: str, expected_latex: str) -> GradeResponse:
    student_expr = parse_latex_expr(student_latex)
    expected_expr = parse_latex_expr(expected_latex)
    return GradeResponse(
        correct=expressions_equivalent(student_expr, expected_expr),
        parsed_student_latex=sp.latex(student_expr),
        error=None,
    )


def _grade_vector(student_latex: str, expected_latex: str) -> GradeResponse:
    student_parts = split_vector_components(student_latex)
    expected_parts = split_vector_components(expected_latex)
    student_exprs = [parse_latex_expr(part) for part in student_parts]
    joined = ", ".join(sp.latex(expr) for expr in student_exprs)
    parsed = rf"\left\langle {joined} \right\rangle"
    if len(student_exprs) != len(expected_parts):
        return GradeResponse(
            correct=False,
            parsed_student_latex=parsed,
            error=f"Expected a {len(expected_parts)}-component vector, got {len(student_exprs)}.",
        )
    expected_exprs = [parse_latex_expr(part) for part in expected_parts]
    correct = all(
        expressions_equivalent(s_expr, e_expr)
        for s_expr, e_expr in zip(student_exprs, expected_exprs, strict=True)
    )
    return GradeResponse(correct=correct, parsed_student_latex=parsed, error=None)


def _grade_equation(student_latex: str, expected_latex: str) -> GradeResponse:
    s_lhs_raw, s_rhs_raw = split_equation(student_latex)
    e_lhs_raw, e_rhs_raw = split_equation(expected_latex)
    s_lhs, s_rhs = parse_latex_expr(s_lhs_raw), parse_latex_expr(s_rhs_raw)
    e_lhs, e_rhs = parse_latex_expr(e_lhs_raw), parse_latex_expr(e_rhs_raw)
    parsed = f"{sp.latex(s_lhs)} = {sp.latex(s_rhs)}"
    return GradeResponse(
        correct=equations_equivalent(s_lhs, s_rhs, e_lhs, e_rhs),
        parsed_student_latex=parsed,
        error=None,
    )


def grade_submission(
    student_latex: str,
    expected_latex: str,
    answer_type: AnswerType,
) -> GradeResponse:
    """Grade a student LaTeX answer against expected_latex without raising on bad input."""
    if not student_latex or not student_latex.strip():
        return GradeResponse(
            correct=False,
            parsed_student_latex="",
            error="Please enter an answer.",
        )
    try:
        if answer_type == "expression":
            return _grade_expression(student_latex, expected_latex)
        if answer_type == "vector":
            return _grade_vector(student_latex, expected_latex)
        return _grade_equation(student_latex, expected_latex)
    except (LatexParseError, ValueError) as exc:
        return GradeResponse(correct=False, parsed_student_latex="", error=str(exc))
    except Exception:
        return GradeResponse(
            correct=False,
            parsed_student_latex="",
            error="Unable to evaluate expression. Check syntax and try again.",
        )
