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
    text = re.sub(r"\\imaginaryI\b", lambda _: r"\imaginaryunit", text)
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
    text = re.sub(r"\\pi(?![a-zA-Z])", lambda _: PI_PLACEHOLDER, text)
    text = re.sub(r"\\sqrt\s+([0-9a-zA-Z])", r"\\sqrt{\1}", text)
    text = re.sub(r"\\sqrt([0-9])", r"\\sqrt{\1}", text)
    text = re.sub(r"\^\s*([+-]\s*[0-9a-zA-Z]+)", r"^{\1}", text)
    return re.sub(r"\s+", " ", text).strip()


def _find_matching(text: str, start: int, open_ch: str, close_ch: str) -> int:
    """Return index of matching close_ch for text[start] == open_ch, or -1."""
    depth = 0
    for idx in range(start, len(text)):
        if text[idx] == open_ch:
            depth += 1
        elif text[idx] == close_ch:
            depth -= 1
            if depth == 0:
                return idx
    return -1


_FUNC_CALL_RE = re.compile(r"\\(" + "|".join(_KNOWN_FUNCTIONS) + r")(?![a-zA-Z])")


def _consume_exponent(latex: str, cursor: int) -> tuple[str | None, int]:
    """Read optional ^exp or ^{exp} starting at cursor, returning (exponent, new_cursor)."""
    while cursor < len(latex) and latex[cursor].isspace():
        cursor += 1
    if cursor >= len(latex) or latex[cursor] != "^":
        return None, cursor
    exp_start = cursor + 1
    while exp_start < len(latex) and latex[exp_start].isspace():
        exp_start += 1
    if exp_start < len(latex) and latex[exp_start] == "{":
        exp_end = _find_matching(latex, exp_start, "{", "}")
        if exp_end != -1:
            return latex[exp_start + 1 : exp_end].strip(), exp_end + 1
    elif exp_start < len(latex):
        return latex[exp_start], exp_start + 1
    return None, cursor


def wrap_function_calls(latex: str) -> str:
    """Parenthesize \\func(arg) and rewrite \\func^{k}(arg) to prevent Lark ambiguity."""
    out: list[str] = []
    pos = 0
    while (match := _FUNC_CALL_RE.search(latex, pos)) is not None:
        out.append(latex[pos : match.start()])
        func_name = match.group(1)
        exponent, cursor = _consume_exponent(latex, match.end())
        while cursor < len(latex) and latex[cursor].isspace():
            cursor += 1
        if cursor < len(latex) and latex[cursor] == "(":
            arg_end = _find_matching(latex, cursor, "(", ")")
            if arg_end != -1:
                inner = wrap_function_calls(latex[cursor + 1 : arg_end])
                if exponent is None:
                    out.append(f"(\\{func_name}({inner}))")
                elif exponent.replace(" ", "") == "-1":
                    out.append(f"(\\{func_name}^{{-1}}({inner}))")
                else:
                    out.append(f"((\\{func_name}({inner}))^{{{exponent}}})")
                pos = arg_end + 1
                continue
        out.append(match.group(0))
        pos = match.end()
    out.append(latex[pos:])
    return "".join(out)
