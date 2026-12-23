"""SymPy verification of all 5 seeded Purdue MA 261 problems in web/src/data/problems.ts."""

import re
from pathlib import Path

import sympy as sp

from app.engine import grade_submission

SEED_FILE = Path(__file__).resolve().parents[2] / "web" / "src" / "data" / "problems.ts"


def _load_seed_answers() -> dict[str, tuple[str, str]]:
    text = SEED_FILE.read_text(encoding="utf-8")
    pattern = re.compile(
        r'id:\s*"([^"]+)".*?expectedLatex:\s*String\.raw`([^`]+)`.*?answerType:\s*"([^"]+)"',
        re.DOTALL,
    )
    matches = {m.group(1): (m.group(2), m.group(3)) for m in pattern.finditer(text)}
    assert len(matches) == 5, f"Expected 5 seed problems, found {len(matches)}"
    return matches


def test_seed_problems_derived_answers_and_variants() -> None:
    seeds = _load_seed_answers()
    s, t, x, y, z = sp.symbols("s t x y z")

    # 1. Multivariable chain rule: z = exp(2x - y^2), x = st, y = s + t => dz/ds
    p1_expected, p1_type = seeds["ma261-01-chain-rule"]
    dz_ds = sp.simplify(sp.diff(sp.exp(2 * (s * t) - (s + t) ** 2), s))
    assert grade_submission(sp.latex(dz_ds), p1_expected, p1_type).correct
    assert grade_submission(r"(2t - 2(s+t))e^{2st - (s+t)^2}", p1_expected, p1_type).correct
    assert not grade_submission(r"2s e^{-s^2 - t^2}", p1_expected, p1_type).correct

    # 2. Gradient vector at P(2, 3, 1): f(x,y,z) = x^2*y*e^(1-z) + z*ln(x^2 - y)
    p2_expected, p2_type = seeds["ma261-02-gradient-vector"]
    f2 = x**2 * y * sp.exp(1 - z) + z * sp.log(x**2 - y)
    grad2 = [sp.diff(f2, var).subs({x: 2, y: 3, z: 1}) for var in (x, y, z)]
    assert grad2 == [16, 3, -12]
    assert grade_submission(r"<16, 3, -12>", p2_expected, p2_type).correct
    assert not grade_submission(r"\langle 16, 3, 12 \rangle", p2_expected, p2_type).correct

    # 3. Tangent plane to x^2 - 2y^2 + 3z^2 + 2xz = 9 at P(2, 1, 1)
    p3_expected, p3_type = seeds["ma261-03-tangent-plane"]
    F3 = x**2 - 2 * y**2 + 3 * z**2 + 2 * x * z
    assert F3.subs({x: 2, y: 1, z: 1}) == 9
    n3 = [sp.diff(F3, var).subs({x: 2, y: 1, z: 1}) for var in (x, y, z)]
    plane_lhs = sp.expand(n3[0] * (x - 2) + n3[1] * (y - 1) + n3[2] * (z - 1))
    assert grade_submission(f"{sp.latex(plane_lhs)} = 0", p3_expected, p3_type).correct
    assert grade_submission(r"z = \frac{9 - 3x + 2y}{5}", p3_expected, p3_type).correct
    assert not grade_submission(r"3x - 2y + 5z = 10", p3_expected, p3_type).correct

    # 4. Double integral int_0^4 int_{sqrt(y)}^2 exp(x^3) dx dy
    p4_expected, p4_type = seeds["ma261-04-double-integral"]
    integral_val = sp.integrate(sp.integrate(sp.exp(x**3), (y, 0, x**2)), (x, 0, 2))
    assert grade_submission(sp.latex(integral_val), p4_expected, p4_type).correct
    assert grade_submission(r"\frac{1}{3}(e^8 - 1)", p4_expected, p4_type).correct

    # 5. Directional derivative of x^2*e^(y-z) + 2yz^2 at (1,2,2) along <2,-1,1>
    p5_expected, p5_type = seeds["ma261-05-directional-derivative"]
    f5 = x**2 * sp.exp(y - z) + 2 * y * z**2
    grad5 = sp.Matrix([sp.diff(f5, var).subs({x: 1, y: 2, z: 2}) for var in (x, y, z)])
    v5 = sp.Matrix([2, -1, 1])
    dir_deriv = sp.simplify(grad5.dot(v5 / v5.norm()))
    assert grade_submission(sp.latex(dir_deriv), p5_expected, p5_type).correct
    assert grade_submission(r"\frac{10}{\sqrt{6}}", p5_expected, p5_type).correct
