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
