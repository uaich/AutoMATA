"""MathLive LaTeX normalization and vector/equation splitting utilities."""

from __future__ import annotations

import re

PI_SYMBOL_NAME = "automataPi"
PI_PLACEHOLDER = rf"\mathit{{{PI_SYMBOL_NAME}}}"

_KNOWN_FUNCTIONS = (
    "arcsin", "arccos", "arctan", "arccsc", "arcsec", "arccot",
    "arsinh", "arcosh", "artanh", "sinh", "cosh", "tanh",
    "sin", "cos", "tan", "csc", "sec", "cot",
    "exp", "ln", "log", "lg",
)

_SPACING_RE = re.compile(
    r"\\[,;:!]|\\(?:quad|qquad|thinspace|medspace|thickspace)\b|\\ "
)
_STYLE_RE = re.compile(r"\\(?:displaystyle|textstyle|scriptstyle|scriptscriptstyle)\b")
_LEFT_RIGHT_RE = re.compile(r"\\(?:left|right)(?![a-zA-Z])\s*(?:\.(?![0-9]))?")


def _replace_func_cmd(match: re.Match[str], fallback_empty: bool) -> str:
    content = match.group(1).strip()
    if content in _KNOWN_FUNCTIONS:
        return f"\\{content}"
    return "" if fallback_empty else content


def strip_mathlive_formatting(latex: str) -> str:
    """Normalize MathLive spacing, delimiters, constants, and operators for SymPy."""
    text = latex.strip()
    text = re.sub(r"\\placeholder\s*\{[^{}]*\}", "", text)
    text = _STYLE_RE.sub("", text)
    text = _LEFT_RIGHT_RE.sub("", text)
    text = re.sub(r"\\exponentialE\b", "e", text)
    text = re.sub(r"\\differentialD\b", "d", text)
    text = re.sub(r"\\imaginaryI\b", r"\\imaginaryunit", text)
    text = re.sub(
        r"\\operatorname\s*\{([a-zA-Z]+)\}",
        lambda m: _replace_func_cmd(m, fallback_empty=False),
        text,
    )
    text = re.sub(r"\\mathrm\s*\{([^{}]*)\}", r"\1", text)
    text = re.sub(
        r"\\text\s*\{([^{}]*)\}",
        lambda m: _replace_func_cmd(m, fallback_empty=True),
        text,
    )
    text = _SPACING_RE.sub(" ", text)
    text = re.sub(r"\\(?:cdot|times)\b", " * ", text)
    text = re.sub(r"\\pi(?![a-zA-Z])", PI_PLACEHOLDER, text)
    text = re.sub(r"\\sqrt\s+([0-9a-zA-Z])", r"\\sqrt{\1}", text)
    text = re.sub(r"\\sqrt([0-9])", r"\\sqrt{\1}", text)
    text = re.sub(r"\^\s*([+-]\s*[0-9a-zA-Z]+)", r"^{\1}", text)
    return re.sub(r"\s+", " ", text).strip()
