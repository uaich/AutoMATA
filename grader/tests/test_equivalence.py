"""Tests for expression equivalence, log forms, timeout isolation, and vector grading."""

import os
import sys
import time
from concurrent.futures import ThreadPoolExecutor

import pytest
import sympy as sp

from app import equivalence
from app.engine import grade_submission


def _is_pid_alive(pid: int) -> bool:
    """Return True if an OS process with the given PID is still running."""
    if sys.platform == "win32":
        import ctypes

        access = 0x1000  # PROCESS_QUERY_LIMITED_INFORMATION
        still_active = 259
        handle = ctypes.windll.kernel32.OpenProcess(access, False, pid)
        if not handle:
            return False
        try:
            code = ctypes.c_ulong()
            if ctypes.windll.kernel32.GetExitCodeProcess(handle, ctypes.byref(code)):
                return code.value == still_active
            return False
        finally:
            ctypes.windll.kernel32.CloseHandle(handle)
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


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


@pytest.mark.parametrize(
    ("student", "expected", "should_match"),
    [
        (r"\log_2(x)", r"\frac{\ln(x)}{\ln(2)}", True),
        (r"\log_{2}(x)", r"\frac{\ln(x)}{\ln(2)}", True),
        (r"\log_2 x", r"\frac{\ln(x)}{\ln(2)}", True),
        (r"\log_2(x)", r"\frac{\log_{10}(x)}{\log_{10}(2)}", True),
        (r"\log_2(x)", r"\frac{\lg(x)}{\lg(2)}", True),
        (r"\log_{10}(x)", r"\lg(x)", True),
        (r"\log_e(x)", r"\ln(x)", True),
        (r"\log_4(x)", r"\frac{1}{2}\log_2(x)", True),
        (r"\log_{1/2}(x)", r"-\log_2(x)", True),
        (r"\log_2(8)", r"3", True),
        (r"\log_2(x^2)", r"2\log_2(x)", True),
        (r"\log_2(x) + \log_2(y)", r"\log_2(xy)", True),
        (r"\log_2(x) - \log_2(y)", r"\log_2\left(\frac{x}{y}\right)", True),
        (r"\log_2^2(x)", r"\left(\frac{\ln(x)}{\ln(2)}\right)^2", True),
        (r"\log^2_2(x)", r"\log_2(x)^2", True),
        (r"2^{\log_2(x)}", r"x", True),
        (r"\log_2(x^2 + 1) + 5", r"\frac{\ln(x^2 + 1)}{\ln(2)} + 5", True),
        (r"\log_2(x)", r"\log_3(x)", False),
        (r"\log_2(x)", r"\ln(x)", False),
        (r"\log_2(x^2 + 1) + 5", r"\log_2(x^2 + 6)", False),
        (r"\log_2(x)^2", r"\log_2(x^2)", False),
    ],
)
def test_base_log_grading_equivalence(student: str, expected: str, should_match: bool) -> None:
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


def test_simplify_timeout_terminates_workers_and_keeps_pool_healthy() -> None:
    pool = equivalence._SimplifyWorkerPool(max_workers=2)
    x = sp.Symbol("x")
    try:
        # Warm one worker process and confirm it is alive.
        assert pool.run(equivalence._run_simplify, sp.sin(x) ** 2 + sp.cos(x) ** 2 - 1, 5.0) == 0
        initial_pids = pool.active_pids()
        assert len(initial_pids) == 1
        assert _is_pid_alive(initial_pids[0])

        # Exceed max_workers with repeated hanging tasks; each timed-out worker must be killed.
        for _ in range(4):
            assert pool.run(time.sleep, 30.0, timeout=0.15) is None
            assert pool.active_pids() == []

        assert not _is_pid_alive(initial_pids[0])

        # A burst of concurrent hanging tasks also must not exhaust or wedge the pool.
        with ThreadPoolExecutor(max_workers=4) as threads:
            futures = [threads.submit(pool.run, time.sleep, 30.0, 0.2) for _ in range(4)]
            assert [fut.result() for fut in futures] == [None, None, None, None]
        assert pool.active_pids() == []

        # Subsequent normal symbolic simplification succeeds immediately with a fresh worker.
        assert pool.run(equivalence._run_simplify, (x + 1) ** 2 - (x**2 + 2 * x + 1), 5.0) == 0
        recovered_pids = pool.active_pids()
        assert len(recovered_pids) == 1
        assert recovered_pids[0] != initial_pids[0]
    finally:
        pool.shutdown()
        assert pool.active_pids() == []


def test_grading_falls_back_cleanly_after_real_worker_timeout(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    pool = equivalence._SimplifyWorkerPool(max_workers=1)
    try:
        def _timed_out_simplify(_expr: sp.Expr, timeout: float = 0.15) -> sp.Expr | None:
            result = pool.run(time.sleep, 30.0, timeout=min(timeout, 0.15))
            return result if isinstance(result, sp.Expr) else None

        monkeypatch.setattr(equivalence, "_safe_simplify", _timed_out_simplify)
        res = grade_submission(r"\log_2(x)", r"\frac{\ln(x)}{\ln(2)}", "expression")
        assert res.correct is True
        assert res.error is None
        assert pool.active_pids() == []
    finally:
        pool.shutdown()


def test_vector_grading_and_dimension_mismatch() -> None:
    ok = grade_submission(
        r"<\frac{2}{\sqrt{2}}, 3\cdot 1, \sin^2(x) + \cos^2(x)>",
        r"\langle \sqrt{2}, 3, 1 \rangle",
        "vector",
    )
    assert ok.correct and ok.error is None
    assert ok.parsed_student_latex.startswith(r"\left\langle")

    log_vec = grade_submission(
        r"<\log_2(x), \log_{10}(y)>",
        r"\langle \frac{\ln(x)}{\ln(2)}, \lg(y) \rangle",
        "vector",
    )
    assert log_vec.correct and log_vec.error is None

    wrong = grade_submission(
        r"\langle 16, -3, -12 \rangle", r"\langle 16, 3, -12 \rangle", "vector"
    )
    assert not wrong.correct and wrong.error is None

    mismatch = grade_submission(r"<1, 2>", r"\langle 1, 2, 3 \rangle", "vector")
    assert not mismatch.correct
    assert mismatch.error is not None and "3-component" in mismatch.error
    assert mismatch.parsed_student_latex == r"\left\langle 1, 2 \right\rangle"
