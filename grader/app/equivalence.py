"""Symbolic and numerical equivalence checks for expressions and equations."""

from __future__ import annotations

import math
import random
from concurrent.futures import ThreadPoolExecutor
from concurrent.futures import TimeoutError as FuturesTimeoutError

import sympy as sp

SYMBOLIC_TIMEOUT_SECONDS = 2.0
NUMERIC_TOLERANCE = 1e-6
MIN_VALID_SAMPLES = 8
MAX_SAMPLE_ATTEMPTS = 64

_EXECUTOR = ThreadPoolExecutor(max_workers=2, thread_name_prefix="sympy-eval")


def _safe_simplify(expr: sp.Expr, timeout: float = SYMBOLIC_TIMEOUT_SECONDS) -> sp.Expr | None:
    """Run sympy.simplify with timeout and exception isolation."""
    future = _EXECUTOR.submit(sp.simplify, expr)
    try:
        result = future.result(timeout=timeout)
    except (FuturesTimeoutError, Exception):
        return None
    return result if isinstance(result, sp.Expr) else None


def _eval_real(expr: sp.Expr, subs: dict[sp.Symbol, float]) -> float | None:
    """Evaluate expr at a real point, returning None on domain or numeric failure."""
    try:
        val = complex(expr.subs(subs).evalf(20))
    except Exception:
        return None
    if not (math.isfinite(val.real) and math.isfinite(val.imag)):
        return None
    if abs(val.imag) > 1e-9:
        return None
    return val.real


def _candidate_points(symbols: list[sp.Symbol], seed: int = 261) -> list[dict[sp.Symbol, float]]:
    """Generate deterministic mixed-sign and positive-domain test points."""
    rng = random.Random(seed)
    points: list[dict[sp.Symbol, float]] = []
    half = MAX_SAMPLE_ATTEMPTS // 2
    for idx in range(MAX_SAMPLE_ATTEMPTS):
        low, high = (-4.5, 4.5) if idx < half else (0.5, 4.5)
        points.append({sym: rng.uniform(low, high) for sym in symbols})
    return points


def _close(a: float, b: float) -> bool:
    return abs(a - b) <= NUMERIC_TOLERANCE * max(1.0, abs(a), abs(b))


def _numeric_expressions_equal(student: sp.Expr, expected: sp.Expr) -> bool:
    """Compare two expressions numerically across random domain-valid points."""
    symbols = sorted(student.free_symbols | expected.free_symbols, key=lambda s: s.name)
    if not symbols:
        s_val, e_val = _eval_real(student, {}), _eval_real(expected, {})
        return s_val is not None and e_val is not None and _close(s_val, e_val)

    valid = 0
    for pt in _candidate_points(symbols):
        s_val, e_val = _eval_real(student, pt), _eval_real(expected, pt)
        if s_val is None or e_val is None:
            continue
        if not _close(s_val, e_val):
            return False
        valid += 1
        if valid >= MIN_VALID_SAMPLES:
            return True
    return False


def expressions_equivalent(student: sp.Expr, expected: sp.Expr) -> bool:
    """Return True if student and expected expressions are mathematically equivalent."""
    simplified = _safe_simplify(student - expected)
    if simplified == 0:
        return True
    return _numeric_expressions_equal(student, expected)


def _numeric_constant_ratio(student_diff: sp.Expr, expected_diff: sp.Expr) -> bool:
    """Verify student_diff / expected_diff is a finite non-zero constant across random points."""
    symbols = sorted(student_diff.free_symbols | expected_diff.free_symbols, key=lambda s: s.name)
    points = [{}] if not symbols else _candidate_points(symbols)
    ratios: list[float] = []
    for pt in points:
        s_val, e_val = _eval_real(student_diff, pt), _eval_real(expected_diff, pt)
        if s_val is None or e_val is None or abs(e_val) < 1e-7:
            continue
        ratio = s_val / e_val
        if not math.isfinite(ratio) or abs(ratio) < 1e-7:
            return False
        if ratios and not _close(ratio, ratios[0]):
            return False
        ratios.append(ratio)
        if len(ratios) >= (1 if not symbols else MIN_VALID_SAMPLES):
            return True
    return False


def equations_equivalent(
    student_lhs: sp.Expr,
    student_rhs: sp.Expr,
    expected_lhs: sp.Expr,
    expected_rhs: sp.Expr,
) -> bool:
    """Return True if student equation is a non-zero constant multiple of expected equation."""
    student_diff = student_lhs - student_rhs
    expected_diff = expected_lhs - expected_rhs
    if expressions_equivalent(student_diff, sp.Integer(0)):
        return expressions_equivalent(expected_diff, sp.Integer(0))
    if expressions_equivalent(expected_diff, sp.Integer(0)):
        return False

    ratio = _safe_simplify(student_diff / expected_diff)
    if ratio is not None and not ratio.free_symbols:
        val = _eval_real(ratio, {})
        if val is not None and abs(val) > 1e-9:
            return True
    return _numeric_constant_ratio(student_diff, expected_diff)
