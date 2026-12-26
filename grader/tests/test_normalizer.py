"""Tests for MathLive LaTeX normalization, vector splitting, and equation splitting."""

import pytest
import sympy as sp

from app.normalizer import split_equation, split_vector_components, strip_mathlive_formatting
from app.parser import LatexParseError, parse_latex_expr


def test_strip_mathlive_formatting_handles_quirks() -> None:
    raw = (
        r"\displaystyle \left(2\cdot x\right) + \text{units} "
        r"+ \placeholder{} \, \; \quad \mathrm{e}^{x}"
    )
    cleaned = strip_mathlive_formatting(raw)
    assert r"\left" not in cleaned and r"\right" not in cleaned
    assert r"\displaystyle" not in cleaned and r"\placeholder" not in cleaned
    assert "*" in cleaned and "e^{x}" in cleaned


@pytest.mark.parametrize(
    ("raw_latex", "expected"),
    [
        (r"x^2 y", sp.Symbol("x") ** 2 * sp.Symbol("y")),
        (r"3x^2 e^{x^3}", 3 * sp.Symbol("x") ** 2 * sp.exp(sp.Symbol("x") ** 3)),
        (r"2\pi x", 2 * sp.pi * sp.Symbol("x")),
        (r"\frac{\pi}{2}", sp.pi / 2),
        (r"\exponentialE^{2x}", sp.exp(2 * sp.Symbol("x"))),
        (r"\operatorname{sin}(x) + \text{cos}(y)", sp.sin(sp.Symbol("x")) + sp.cos(sp.Symbol("y"))),
        (r"\sin^2(x) + \cos^2(x)", sp.sin(sp.Symbol("x")) ** 2 + sp.cos(sp.Symbol("x")) ** 2),
        (r"\tan^{-1}(x) + 1", sp.atan(sp.Symbol("x")) + 1),
        (r"\log_2(x)", sp.log(sp.Symbol("x"), 2)),
        (r"\log_{2}(x)", sp.log(sp.Symbol("x"), 2)),
        (r"\log_{10}(x)", sp.log(sp.Symbol("x"), 10)),
        (r"\log_10(x)", sp.log(sp.Symbol("x"), 10)),
        (r"\log_2 x", sp.log(sp.Symbol("x"), 2)),
        (r"\log_{10} x", sp.log(sp.Symbol("x"), 10)),
        (r"\log_a(x)", sp.log(sp.Symbol("x"), sp.Symbol("a"))),
        (r"\log_e(x)", sp.log(sp.Symbol("x"))),
        (r"\log_\pi(x)", sp.log(sp.Symbol("x"), sp.pi)),
        (r"\log_{1/2}(x)", -sp.log(sp.Symbol("x"), 2)),
        (r"\log_{\frac{1}{2}}(x)", -sp.log(sp.Symbol("x"), 2)),
        (r"\log_{2x}(y)", sp.log(sp.Symbol("y")) / sp.log(2 * sp.Symbol("x"))),
        (r"\log_2^3(x)", sp.log(sp.Symbol("x"), 2) ** 3),
        (r"\log^3_2(x)", sp.log(sp.Symbol("x"), 2) ** 3),
        (r"\log_2(x)^2", sp.log(sp.Symbol("x"), 2) ** 2),
        (r"\log_2 \frac{x}{2}", sp.log(sp.Symbol("x") / 2, 2)),
        (r"\log_2 \sqrt{x}", sp.log(sp.sqrt(sp.Symbol("x")), 2)),
        (r"\log_2|x|", sp.log(sp.Abs(sp.Symbol("x")), 2)),
        (r"\log_2(\log_3(x))", sp.log(sp.log(sp.Symbol("x"), 3), 2)),
        (r"\operatorname{log}_2(x)", sp.log(sp.Symbol("x"), 2)),
        (r"\mathrm{log}_2(x)", sp.log(sp.Symbol("x"), 2)),
        (r"\log_2(x^2 + 1) + 5", sp.log(sp.Symbol("x") ** 2 + 1, 2) + 5),
    ],
)
def test_parse_latex_expr_quirks(raw_latex: str, expected: sp.Expr) -> None:
    assert sp.simplify(parse_latex_expr(raw_latex) - expected) == 0


@pytest.mark.parametrize(
    "bad_log",
    [r"\log_2", r"\log_{}(x)", r"\log_(x)", r"\log_2()", r"\log_2("],
)
def test_malformed_base_log_raises_parse_error(bad_log: str) -> None:
    with pytest.raises(LatexParseError):
        parse_latex_expr(bad_log)


def test_vector_and_equation_splitters() -> None:
    assert split_vector_components(r"<1, \frac{2}{3}, -4>") == ["1", r"\frac{2}{3}", "-4"]
    assert split_vector_components(r"\left\langle x^2, (a, b), \sqrt{5} \right\rangle") == [
        "x^2", "(a, b)", r"\sqrt{5}",
    ]
    with pytest.raises(ValueError):
        split_vector_components("1, 2, 3")
    with pytest.raises(ValueError):
        split_vector_components(r"\langle 1, , 3 \rangle")

    assert split_equation("2x - 4y + 6z = 10") == ("2x - 4y + 6z", "10")
    for bad in ("2x - 4y", "x = y = z", "x = "):
        with pytest.raises(ValueError):
            split_equation(bad)
    with pytest.raises(LatexParseError):
        parse_latex_expr("")
