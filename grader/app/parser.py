"""SymPy Lark LaTeX parsing with ambiguity resolution and constant normalization."""

from __future__ import annotations

import sympy as sp
from lark import Tree
from sympy.core.function import AppliedUndef
from sympy.core.relational import Relational
from sympy.parsing.latex import parse_latex

from app.normalizer import PI_SYMBOL_NAME, normalize_latex


class LatexParseError(ValueError):
    """Raised when a LaTeX string cannot be parsed into a valid SymPy expression."""


def _flatten_candidates(node: object) -> list[sp.Expr]:
    """Recursively collect candidate SymPy Exprs from a Lark parse/ambiguity tree."""
    if isinstance(node, Tree):
        out: list[sp.Expr] = []
        for child in node.children:
            out.extend(_flatten_candidates(child))
        return out
    if isinstance(node, sp.Expr):
        return [node]
    return []


def _candidate_score(expr: sp.Expr) -> tuple[int, int]:
    """Lower is better: avoid AppliedUndef and prefer tighter function argument binding."""
    undef_count = len(expr.atoms(AppliedUndef))
    func_arg_ops = sum(
        sp.count_ops(arg)
        for fn in expr.atoms(sp.Function)
        if not isinstance(fn, AppliedUndef)
        for arg in fn.args
    )
    return (undef_count, int(func_arg_ops))


def parse_latex_expr(raw_latex: str) -> sp.Expr:
    """Normalize and parse a LaTeX expression into a SymPy Expr."""
    normalized = normalize_latex(raw_latex)
    if not normalized:
        raise LatexParseError("Input cannot be empty.")
    try:
        parsed = parse_latex(normalized, backend="lark")
    except Exception as exc:
        raise LatexParseError(f"Could not parse LaTeX expression: {raw_latex.strip()}") from exc

    if isinstance(parsed, Relational):
        raise LatexParseError("Expected an expression, not an equation or inequality.")
    if isinstance(parsed, Tree):
        candidates = _flatten_candidates(parsed)
        if not candidates:
            raise LatexParseError(f"Could not interpret LaTeX expression: {raw_latex.strip()}")
        expr = min(candidates, key=_candidate_score)
    elif isinstance(parsed, sp.Expr):
        expr = parsed
    else:
        raise LatexParseError(f"Unsupported mathematical object in input: {raw_latex.strip()}")

    return expr.subs({sp.Symbol("e"): sp.E, sp.Symbol(PI_SYMBOL_NAME): sp.pi})
