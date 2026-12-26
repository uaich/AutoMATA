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
    text = re.sub(
        r"\\mathrm\s*\{([^{}]*)\}",
        lambda m: _replace_func_cmd(m, fallback_empty=False),
        text,
    )
    text = re.sub(
        r"\\text\s*\{([^{}]*)\}",
        lambda m: _replace_func_cmd(m, fallback_empty=True),
        text,
    )
    text = re.sub(r"\\(?:l|r)vert(?![a-zA-Z])", "|", text)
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
_FRAC_CMD_RE = re.compile(r"\\(?:d|t)?frac(?![a-zA-Z])")
_SQRT_CMD_RE = re.compile(r"\\sqrt(?![a-zA-Z])")
_LATEX_CMD_RE = re.compile(r"\\[a-zA-Z]+")
_NUMBER_RE = re.compile(r"\d+(?:\.\d*)?")


def _consume_exponent(latex: str, cursor: int) -> tuple[str | None, int]:
    """Read optional ^exp or ^{exp} starting at cursor, returning (exponent, new_cursor)."""
    orig = cursor
    while cursor < len(latex) and latex[cursor].isspace():
        cursor += 1
    if cursor >= len(latex) or latex[cursor] != "^":
        return None, orig
    exp_start = cursor + 1
    while exp_start < len(latex) and latex[exp_start].isspace():
        exp_start += 1
    if exp_start < len(latex) and latex[exp_start] == "{":
        exp_end = _find_matching(latex, exp_start, "{", "}")
        if exp_end != -1:
            return latex[exp_start + 1 : exp_end].strip(), exp_end + 1
    elif exp_start < len(latex):
        return latex[exp_start], exp_start + 1
    return None, orig


def _consume_subscript(latex: str, cursor: int) -> tuple[str | None, int]:
    """Read optional _base or _{base} starting at cursor, returning (base, new_cursor)."""
    orig = cursor
    while cursor < len(latex) and latex[cursor].isspace():
        cursor += 1
    if cursor >= len(latex) or latex[cursor] != "_":
        return None, orig
    sub_start = cursor + 1
    while sub_start < len(latex) and latex[sub_start].isspace():
        sub_start += 1
    if sub_start >= len(latex):
        return None, orig
    if latex[sub_start] == "{":
        sub_end = _find_matching(latex, sub_start, "{", "}")
        if sub_end != -1:
            return latex[sub_start + 1 : sub_end].strip(), sub_end + 1
        return None, orig
    if latex.startswith(r"\mathit{", sub_start):
        end = _find_matching(latex, sub_start + len(r"\mathit"), "{", "}")
        if end != -1:
            return latex[sub_start : end + 1], end + 1
        return None, orig
    if (cmd := _LATEX_CMD_RE.match(latex, sub_start)) is not None:
        return cmd.group(0), cmd.end()
    if (num := re.match(r"\d+", latex[sub_start:])) is not None:
        return num.group(0), sub_start + num.end()
    if latex[sub_start].isalpha():
        return latex[sub_start], sub_start + 1
    return None, orig


def _find_closing_bar(latex: str, start: int) -> int:
    """Return index of matching closing '|' for latex[start] == '|', or -1."""
    brace_depth = 0
    paren_depth = 0
    for idx in range(start + 1, len(latex)):
        ch = latex[idx]
        if ch == "{":
            brace_depth += 1
        elif ch == "}" and brace_depth > 0:
            brace_depth -= 1
        elif ch == "(":
            paren_depth += 1
        elif ch == ")" and paren_depth > 0:
            paren_depth -= 1
        elif ch == "|" and brace_depth == 0 and paren_depth == 0:
            return idx
    return -1


def _consume_log_argument(latex: str, cursor: int) -> tuple[str | None, int]:
    """Read the argument of a base-log: (...), {...}, |...|, or a single LaTeX atom."""
    orig = cursor
    while cursor < len(latex) and latex[cursor].isspace():
        cursor += 1
    if cursor >= len(latex):
        return None, orig

    ch = latex[cursor]
    if ch == "(":
        end = _find_matching(latex, cursor, "(", ")")
        if end == -1:
            return None, orig
        return latex[cursor + 1 : end], end + 1

    if ch == "{":
        end = _find_matching(latex, cursor, "{", "}")
        if end == -1:
            return None, orig
        return latex[cursor + 1 : end], end + 1

    if ch == "|":
        end = _find_closing_bar(latex, cursor)
        if end == -1:
            return None, orig
        return latex[cursor : end + 1], end + 1

    atom_start = cursor
    if (m := _FRAC_CMD_RE.match(latex, cursor)) is not None:
        pos = m.end()
        for _ in range(2):
            while pos < len(latex) and latex[pos].isspace():
                pos += 1
            if pos >= len(latex) or latex[pos] != "{":
                return None, orig
            close = _find_matching(latex, pos, "{", "}")
            if close == -1:
                return None, orig
            pos = close + 1
        atom_end = pos
    elif (m := _SQRT_CMD_RE.match(latex, cursor)) is not None:
        pos = m.end()
        while pos < len(latex) and latex[pos].isspace():
            pos += 1
        if pos < len(latex) and latex[pos] == "[":
            close_sq = _find_matching(latex, pos, "[", "]")
            if close_sq == -1:
                return None, orig
            pos = close_sq + 1
            while pos < len(latex) and latex[pos].isspace():
                pos += 1
        if pos >= len(latex) or latex[pos] != "{":
            return None, orig
        close = _find_matching(latex, pos, "{", "}")
        if close == -1:
            return None, orig
        atom_end = close + 1
    elif latex.startswith(r"\mathit{", cursor):
        close = _find_matching(latex, cursor + len(r"\mathit"), "{", "}")
        if close == -1:
            return None, orig
        atom_end = close + 1
    elif (m := _FUNC_CALL_RE.match(latex, cursor)) is not None:
        pos = m.end()
        nested_sub: str | None = None
        if m.group(1) == "log":
            nested_sub, pos = _consume_subscript(latex, pos)
        _, pos = _consume_exponent(latex, pos)
        if m.group(1) == "log" and nested_sub is None:
            _, pos = _consume_subscript(latex, pos)
        nested_arg, end = _consume_log_argument(latex, pos)
        if nested_arg is None:
            return None, orig
        return latex[atom_start:end], end
    elif (m := _LATEX_CMD_RE.match(latex, cursor)) is not None:
        if m.group(0) not in _GREEK_CMDS:
            return None, orig
        atom_end = m.end()
    elif (m := _NUMBER_RE.match(latex, cursor)) is not None:
        atom_end = m.end()
    elif ch.isalpha():
        atom_end = cursor + 1
    else:
        return None, orig

    pos = atom_end
    for _ in range(2):
        sub_val, next_pos = _consume_subscript(latex, pos)
        if sub_val is not None:
            pos = next_pos
            continue
        exp_val, next_pos = _consume_exponent(latex, pos)
        if exp_val is not None:
            pos = next_pos
            continue
        break
    return latex[atom_start:pos], pos


def wrap_function_calls(latex: str) -> str:
    """Parenthesize \\func(arg), rewrite \\func^{k}(arg), and normalize base-log notation."""
    out: list[str] = []
    pos = 0
    while (match := _FUNC_CALL_RE.search(latex, pos)) is not None:
        out.append(latex[pos : match.start()])
        func_name = match.group(1)
        cursor = match.end()
        base: str | None = None
        exponent: str | None = None
        if func_name == "log":
            base, cursor = _consume_subscript(latex, cursor)
            exponent, cursor = _consume_exponent(latex, cursor)
            if base is None:
                base, cursor = _consume_subscript(latex, cursor)
        else:
            exponent, cursor = _consume_exponent(latex, cursor)

        if func_name == "log" and base is not None:
            if base:
                arg, arg_end = _consume_log_argument(latex, cursor)
                if arg is not None and arg.strip():
                    inner_arg = wrap_function_calls(arg)
                    inner_base = wrap_function_calls(base)
                    log_expr = rf"(\frac{{\ln({inner_arg})}}{{\ln({inner_base})}})"
                    if exponent is not None:
                        inner_exp = wrap_function_calls(exponent)
                        out.append(f"({log_expr}^{{{inner_exp}}})")
                    else:
                        out.append(log_expr)
                    pos = arg_end
                    continue
            out.append(match.group(0))
            pos = match.end()
            continue

        while cursor < len(latex) and latex[cursor].isspace():
            cursor += 1
        if cursor < len(latex) and latex[cursor] == "(":
            arg_end = _find_matching(latex, cursor, "(", ")")
            if arg_end != -1:
                inner = wrap_function_calls(latex[cursor + 1 : arg_end])
                if exponent is None:
                    out.append(f"(\\{func_name}({inner}))")
                elif exponent.replace(" ", "") == "-1" and func_name in _INVERSE_TRIG:
                    out.append(f"(\\{_INVERSE_TRIG[func_name]}({inner}))")
                else:
                    inner_exp = wrap_function_calls(exponent)
                    out.append(f"((\\{func_name}({inner}))^{{{inner_exp}}})")
                pos = arg_end + 1
                continue
        out.append(match.group(0))
        pos = match.end()
    out.append(latex[pos:])
    return "".join(out)


_INVERSE_TRIG = {
    "sin": "arcsin", "cos": "arccos", "tan": "arctan",
    "csc": "arccsc", "sec": "arcsec", "cot": "arccot",
}
_GREEK_CMDS = {
    "\\alpha", "\\beta", "\\gamma", "\\delta", "\\epsilon", "\\varepsilon",
    "\\zeta", "\\eta", "\\theta", "\\vartheta", "\\kappa", "\\lambda",
    "\\mu", "\\nu", "\\xi", "\\rho", "\\varrho", "\\tau", "\\upsilon",
    "\\phi", "\\varphi", "\\chi", "\\psi", "\\omega",
}
_TOKEN_RE = re.compile(
    r"\\mathit\{[a-zA-Z]+\}|\\[a-zA-Z]+|\d+(?:\.\d*)?|[a-zA-Z]|[^\s]"
)
_LEFT_ENDS = {"NUM", "SYM", "MATHIT", "GREEK", "RPAREN", "RBRACE"}
_RIGHT_STARTS = {"NUM", "SYM", "MATHIT", "GREEK", "LPAREN", "CMD"}


def _classify_token(tok: str) -> str:
    if tok.startswith(r"\mathit{"):
        return "MATHIT"
    if tok in _GREEK_CMDS:
        return "GREEK"
    if tok.startswith("\\"):
        return "CMD"
    if tok[0].isdigit():
        return "NUM"
    if tok.isalpha():
        return "SYM"
    return {"(": "LPAREN", ")": "RPAREN", "{": "LBRACE", "}": "RBRACE"}.get(tok, "OP")


def insert_implicit_multiplication(latex: str) -> str:
    """Insert explicit '*' at implicit-multiplication boundaries for SymPy Lark."""
    tokens = [(tok, _classify_token(tok)) for tok in _TOKEN_RE.findall(latex)]
    out: list[str] = []
    sub_depth = 0
    for idx, (tok, kind) in enumerate(tokens):
        if idx > 0:
            prev_tok, prev_kind = tokens[idx - 1]
            if (
                sub_depth == 0
                and prev_kind in _LEFT_ENDS
                and kind in _RIGHT_STARTS
                and not (kind == "LPAREN" and _is_log_base(tokens, idx))
            ):
                out.append(" * ")
            elif prev_kind == "CMD" and kind in {"SYM", "NUM", "MATHIT"}:
                out.append(" ")
        if tok == "{" and idx > 0 and tokens[idx - 1][0] == "_":
            sub_depth += 1
        elif tok == "}" and sub_depth > 0:
            sub_depth -= 1
        out.append(tok)
    return "".join(out)


def _is_log_base(tokens: list[tuple[str, str]], next_idx: int) -> bool:
    """Return True if token before next_idx ends the base of \\log_b or \\log_{b}."""
    prev_kind = tokens[next_idx - 1][1]
    if prev_kind in {"NUM", "SYM"}:
        return (
            next_idx >= 3
            and tokens[next_idx - 2][0] == "_"
            and tokens[next_idx - 3][0] == r"\log"
        )
    depth = 0
    for idx in range(next_idx - 1, -1, -1):
        if tokens[idx][0] == "}":
            depth += 1
        elif tokens[idx][0] == "{":
            depth -= 1
            if depth == 0:
                return idx >= 2 and tokens[idx - 1][0] == "_" and tokens[idx - 2][0] == r"\log"
    return False


def normalize_latex(latex: str) -> str:
    """Run the full MathLive-to-SymPy LaTeX normalization pipeline."""
    cleaned = strip_mathlive_formatting(latex)
    cleaned = re.sub(r"\\(d|t)?frac\s*([0-9a-zA-Z])\s*([0-9a-zA-Z])", r"\\frac{\2}{\3}", cleaned)
    wrapped = wrap_function_calls(cleaned)
    return insert_implicit_multiplication(wrapped)


def split_vector_components(latex: str) -> list[str]:
    """Extract top-level comma-separated components from <a, b, c> or \\langle a, b, c \\rangle."""
    text = _LEFT_RIGHT_RE.sub("", _STYLE_RE.sub("", latex.strip())).strip()
    if text.startswith(r"\langle") and text.endswith(r"\rangle"):
        inner = text[len(r"\langle") : -len(r"\rangle")].strip()
    elif text.startswith(r"\lt") and text.endswith(r"\gt"):
        inner = text[len(r"\lt") : -len(r"\gt")].strip()
    elif text.startswith("<") and text.endswith(">"):
        inner = text[1:-1].strip()
    else:
        raise ValueError("Vector must be enclosed in <...> or \\langle ... \\rangle.")
    if not inner:
        raise ValueError("Vector cannot be empty.")

    parts: list[str] = []
    buf: list[str] = []
    depths = {"{": 0, "(": 0, "[": 0}
    closers = {"}": "{", ")": "(", "]": "["}
    for ch in inner:
        if ch in depths:
            depths[ch] += 1
        elif ch in closers and depths[closers[ch]] > 0:
            depths[closers[ch]] -= 1
        if ch == "," and all(v == 0 for v in depths.values()):
            part = "".join(buf).strip()
            if not part:
                raise ValueError("Vector contains an empty component.")
            parts.append(part)
            buf = []
        else:
            buf.append(ch)
    last = "".join(buf).strip()
    if not last:
        raise ValueError("Vector contains an empty component.")
    parts.append(last)
    return parts


def split_equation(latex: str) -> tuple[str, str]:
    """Split a LaTeX equation into (lhs, rhs), requiring exactly one '=' sign."""
    cleaned = _STYLE_RE.sub("", latex.strip()).strip()
    if "=" not in cleaned:
        raise ValueError("Equation must contain an '=' sign.")
    sides = cleaned.split("=")
    if len(sides) != 2:
        raise ValueError("Equation must contain exactly one '=' sign.")
    lhs, rhs = sides[0].strip(), sides[1].strip()
    if not lhs or not rhs:
        raise ValueError("Both sides of the equation must be non-empty.")
    return lhs, rhs
