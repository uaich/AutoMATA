"""Symbolic and numerical equivalence checks for expressions and equations."""

from __future__ import annotations

import atexit
import math
import multiprocessing
import random
import threading
import time
from collections import deque
from collections.abc import Callable
from multiprocessing.connection import Connection
from typing import Any

import sympy as sp

SYMBOLIC_TIMEOUT_SECONDS = 2.0
WORKER_STARTUP_TIMEOUT_SECONDS = 15.0
MAX_SIMPLIFY_WORKERS = 2
NUMERIC_TOLERANCE = 1e-6
MIN_VALID_SAMPLES = 8
MAX_SAMPLE_ATTEMPTS = 64

_READY_SENTINEL = "__ready__"
_MP_CTX = multiprocessing.get_context("spawn")


def _run_simplify(expr: sp.Expr) -> sp.Expr:
    """Top-level picklable wrapper around sympy.simplify for spawned workers."""
    return sp.simplify(expr)


_SIMPLIFY_FN: Callable[[sp.Expr], sp.Expr] = _run_simplify


def _simplify_worker_main(conn: Connection) -> None:
    """Isolated child-process loop executing symbolic simplification jobs."""
    try:
        conn.send(_READY_SENTINEL)
    except OSError:
        return
    while True:
        try:
            func, arg = conn.recv()
        except (EOFError, OSError):
            break
        try:
            result = func(arg)
        except Exception:
            reply: tuple[str, object] = ("error", None)
        else:
            reply = ("ok", result)
        try:
            conn.send(reply)
        except Exception:
            try:
                conn.send(("error", None))
            except Exception:
                break


class _SimplifyWorker:
    """Single isolated worker process supporting immediate termination on timeout."""

    def __init__(self, startup_timeout: float = WORKER_STARTUP_TIMEOUT_SECONDS) -> None:
        parent_conn, child_conn = _MP_CTX.Pipe(duplex=True)
        proc = _MP_CTX.Process(
            target=_simplify_worker_main,
            args=(child_conn,),
            name="sympy-simplify-worker",
            daemon=True,
        )
        proc.start()
        child_conn.close()
        self._conn = parent_conn
        self._proc = proc
        if not self._wait_ready(startup_timeout):
            self.terminate()
            raise RuntimeError("Simplify worker failed to initialize before startup timeout.")

    @property
    def pid(self) -> int | None:
        return self._proc.pid

    def is_alive(self) -> bool:
        return self._proc.is_alive()

    def _wait_ready(self, timeout: float) -> bool:
        try:
            if not self._conn.poll(timeout):
                return False
            return self._conn.recv() == _READY_SENTINEL
        except (EOFError, OSError):
            return False

    def execute(self, func: Callable[[Any], Any], arg: Any, timeout: float) -> tuple[bool, Any]:
        """Execute func(arg) in the worker. Returns (worker_still_healthy, result)."""
        try:
            self._conn.send((func, arg))
            if not self._conn.poll(timeout):
                return False, None
            status, payload = self._conn.recv()
        except Exception:
            return False, None
        if status == "ok":
            return True, payload
        return True, None

    def close(self) -> None:
        """Gracefully stop the worker process, falling back to hard termination."""
        try:
            self._conn.close()
        except OSError:
            pass
        if self._proc.is_alive():
            self._proc.join(timeout=0.5)
        if self._proc.is_alive():
            self.terminate()
        else:
            self._proc.join(timeout=0.5)

    def terminate(self) -> None:
        """Forcibly terminate and reap the worker process."""
        if self._proc.is_alive():
            self._proc.terminate()
            self._proc.join(timeout=1.0)
        if self._proc.is_alive():
            self._proc.kill()
            self._proc.join(timeout=1.0)
        else:
            self._proc.join(timeout=0.1)
        try:
            self._conn.close()
        except OSError:
            pass


class _SimplifyWorkerPool:
    """Bounded pool of isolated worker processes that kills timed-out tasks."""

    def __init__(
        self,
        max_workers: int = MAX_SIMPLIFY_WORKERS,
        startup_timeout: float = WORKER_STARTUP_TIMEOUT_SECONDS,
    ) -> None:
        self._max_workers = max_workers
        self._startup_timeout = startup_timeout
        self._cond = threading.Condition()
        self._slots: deque[_SimplifyWorker | None] = deque([None] * max_workers)
        self._active: set[_SimplifyWorker] = set()

    def _acquire_slot(self, timeout: float) -> tuple[bool, _SimplifyWorker | None]:
        deadline = time.monotonic() + timeout
        with self._cond:
            while not self._slots:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    return False, None
                self._cond.wait(timeout=remaining)
            return True, self._slots.popleft()

    def _release_slot(self, worker: _SimplifyWorker | None) -> None:
        with self._cond:
            if worker is not None:
                self._slots.appendleft(worker)
            else:
                self._slots.append(None)
            self._cond.notify()

    def _discard(self, worker: _SimplifyWorker, *, graceful: bool = False) -> None:
        with self._cond:
            self._active.discard(worker)
        if graceful:
            worker.close()
        else:
            worker.terminate()

    def run(self, func: Callable[[Any], Any], arg: Any, timeout: float) -> Any:
        if timeout <= 0:
            return None
        acquired, worker = self._acquire_slot(timeout)
        if not acquired:
            return None

        reusable: _SimplifyWorker | None = None
        try:
            if worker is None or not worker.is_alive():
                if worker is not None:
                    self._discard(worker)
                try:
                    worker = _SimplifyWorker(startup_timeout=self._startup_timeout)
                except Exception:
                    return None
                with self._cond:
                    self._active.add(worker)

            healthy, result = worker.execute(func, arg, timeout=timeout)
            if healthy:
                reusable = worker
                return result

            self._discard(worker)
            return None
        finally:
            self._release_slot(reusable)

    def active_pids(self) -> list[int]:
        """Return PIDs of currently alive worker processes managed by this pool."""
        with self._cond:
            return [w.pid for w in self._active if w.is_alive() and w.pid is not None]

    def shutdown(self) -> None:
        """Close idle workers and terminate any remaining active worker processes."""
        with self._cond:
            idle_workers = [w for w in self._slots if w is not None]
            self._slots = deque([None] * len(self._slots))
            remaining_active = set(self._active) - set(idle_workers)
            self._cond.notify_all()

        for worker in idle_workers:
            self._discard(worker, graceful=True)
        for worker in remaining_active:
            self._discard(worker)


_POOL = _SimplifyWorkerPool(max_workers=MAX_SIMPLIFY_WORKERS)


def shutdown_simplify_pool() -> None:
    """Terminate all active SymPy simplification worker processes."""
    _POOL.shutdown()


atexit.register(shutdown_simplify_pool)


def _safe_simplify(expr: sp.Expr, timeout: float = SYMBOLIC_TIMEOUT_SECONDS) -> sp.Expr | None:
    """Run sympy.simplify in a terminable worker process with timeout isolation."""
    result = _POOL.run(_SIMPLIFY_FN, expr, timeout=timeout)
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
