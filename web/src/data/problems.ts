import type { Problem } from "@/types/problem";

export const PROBLEMS: Problem[] = [
  {
    id: "ma261-01-chain-rule",
    title: "Multivariable Chain Rule",
    topic: "Partial Derivatives & Chain Rule",
    promptLatex: String.raw`\begin{aligned}
&\text{Let } z = e^{2x - y^2}, \text{ where } x = st \text{ and } y = s + t. \\[0.5em]
&\text{Find } \dfrac{\partial z}{\partial s} \text{ in terms of } s \text{ and } t.
\end{aligned}`,
    expectedLatex: String.raw`-2s e^{-s^2 - t^2}`,
    answerType: "expression",
    hint: "Apply the multivariable chain rule ∂z/∂s = (∂z/∂x)(∂x/∂s) + (∂z/∂y)(∂y/∂s), then substitute x = st and y = s + t and simplify the exponent 2x - y².",
    solutionStepsLatex: [
      String.raw`\dfrac{\partial z}{\partial s} = \dfrac{\partial z}{\partial x}\dfrac{\partial x}{\partial s} + \dfrac{\partial z}{\partial y}\dfrac{\partial y}{\partial s}`,
      String.raw`\dfrac{\partial z}{\partial x} = 2e^{2x - y^2}, \quad \dfrac{\partial z}{\partial y} = -2y\,e^{2x - y^2}, \quad \dfrac{\partial x}{\partial s} = t, \quad \dfrac{\partial y}{\partial s} = 1`,
      String.raw`\dfrac{\partial z}{\partial s} = 2t\,e^{2x - y^2} - 2y\,e^{2x - y^2} = 2(t - y)\,e^{2x - y^2}`,
      String.raw`\text{Substitute } x = st \text{ and } y = s + t: \quad 2x - y^2 = 2st - (s^2 + 2st + t^2) = -s^2 - t^2`,
      String.raw`\dfrac{\partial z}{\partial s} = 2\bigl(t - (s + t)\bigr)e^{-s^2 - t^2} = -2s\,e^{-s^2 - t^2}`,
    ],
  },
  {
    id: "ma261-02-gradient-vector",
    title: "Gradient Vector at a Point",
    topic: "Gradient & Partial Derivatives",
    promptLatex: String.raw`\begin{aligned}
&\text{Let } f(x, y, z) = x^2 y\,e^{1 - z} + z\ln(x^2 - y). \\[0.5em]
&\text{Compute the gradient vector } \nabla f(2, 3, 1).
\end{aligned}`,
    expectedLatex: String.raw`\langle 16, 3, -12 \rangle`,
    answerType: "vector",
    hint: "Compute f_x, f_y, and f_z separately before substituting (2, 3, 1). Notice that 1 - z = 0 and x² - y = 1 at the point.",
    solutionStepsLatex: [
      String.raw`f_x(x, y, z) = 2xy\,e^{1 - z} + \dfrac{2xz}{x^2 - y} \implies f_x(2, 3, 1) = 2(2)(3)e^{0} + \dfrac{2(2)(1)}{4 - 3} = 12 + 4 = 16`,
      String.raw`f_y(x, y, z) = x^2 e^{1 - z} - \dfrac{z}{x^2 - y} \implies f_y(2, 3, 1) = 4e^{0} - \dfrac{1}{4 - 3} = 4 - 1 = 3`,
      String.raw`f_z(x, y, z) = -x^2 y\,e^{1 - z} + \ln(x^2 - y) \implies f_z(2, 3, 1) = -4(3)e^{0} + \ln(1) = -12`,
      String.raw`\nabla f(2, 3, 1) = \langle 16,\; 3,\; -12 \rangle`,
    ],
  },
  {
    id: "ma261-03-tangent-plane",
    title: "Tangent Plane to an Implicit Surface",
    topic: "Tangent Planes & Linear Approximation",
    promptLatex: String.raw`\begin{aligned}
&\text{Find an equation of the tangent plane to the surface} \\[0.35em]
&x^2 - 2y^2 + 3z^2 + 2xz = 9 \quad \text{at the point } P(2, 1, 1).
\end{aligned}`,
    expectedLatex: String.raw`3x - 2y + 5z = 9`,
    answerType: "equation",
    hint: "Treat the surface as a level surface F(x, y, z) = 9. The gradient ∇F(2, 1, 1) is normal to the tangent plane at P(2, 1, 1).",
    solutionStepsLatex: [
      String.raw`\text{Let } F(x, y, z) = x^2 - 2y^2 + 3z^2 + 2xz. \quad \text{Check: } F(2, 1, 1) = 4 - 2 + 3 + 4 = 9`,
      String.raw`\nabla F(x, y, z) = \langle 2x + 2z,\; -4y,\; 6z + 2x \rangle`,
      String.raw`\mathbf{n} = \nabla F(2, 1, 1) = \langle 6,\; -4,\; 10 \rangle`,
      String.raw`6(x - 2) - 4(y - 1) + 10(z - 1) = 0 \implies 6x - 4y + 10z = 18`,
      String.raw`\text{Dividing by } 2: \quad 3x - 2y + 5z = 9`,
    ],
  },
  {
    id: "ma261-04-double-integral",
    title: "Double Integral via Order Reversal",
    topic: "Double Integrals over General Regions",
    promptLatex: String.raw`\begin{aligned}
&\text{Evaluate the iterated integral by reversing the order of integration:} \\[0.45em]
&\int_{0}^{4} \int_{\sqrt{y}}^{2} e^{x^3}\,dx\,dy
\end{aligned}`,
    expectedLatex: String.raw`\frac{e^8 - 1}{3}`,
    answerType: "expression",
    hint: "Sketch the region bounded by x = √y, x = 2, and y = 0. Rewrite it as a Type I region with 0 ≤ x ≤ 2 and 0 ≤ y ≤ x².",
    solutionStepsLatex: [
      String.raw`D = \{(x, y) : 0 \le y \le 4,\; \sqrt{y} \le x \le 2\} = \{(x, y) : 0 \le x \le 2,\; 0 \le y \le x^2\}`,
      String.raw`\int_{0}^{4} \int_{\sqrt{y}}^{2} e^{x^3}\,dx\,dy = \int_{0}^{2} \int_{0}^{x^2} e^{x^3}\,dy\,dx`,
      String.raw`= \int_{0}^{2} x^2 e^{x^3}\,dx \quad \text{with } u = x^3,\; du = 3x^2\,dx`,
      String.raw`= \left[\dfrac{1}{3}e^{x^3}\right]_{0}^{2} = \dfrac{e^8 - 1}{3}`,
    ],
  },
  {
    id: "ma261-05-directional-derivative",
    title: "Directional Derivative (Non-Unit Vector)",
    topic: "Directional Derivatives & Gradients",
    promptLatex: String.raw`\begin{aligned}
&\text{Find the directional derivative of } f(x, y, z) = x^2 e^{y - z} + 2yz^2 \\[0.35em]
&\text{at } P(1, 2, 2) \text{ in the direction of } \mathbf{v} = \langle 2, -1, 1 \rangle.
\end{aligned}`,
    expectedLatex: String.raw`\frac{5\sqrt{6}}{3}`,
    answerType: "expression",
    hint: "First normalize v into a unit vector u = v / ||v||, then compute D_u f(1, 2, 2) = ∇f(1, 2, 2) · u.",
    solutionStepsLatex: [
      String.raw`\nabla f(x, y, z) = \langle 2x\,e^{y - z},\; x^2 e^{y - z} + 2z^2,\; -x^2 e^{y - z} + 4yz \rangle`,
      String.raw`\nabla f(1, 2, 2) = \langle 2e^0,\; e^0 + 8,\; -e^0 + 16 \rangle = \langle 2,\; 9,\; 15 \rangle`,
      String.raw`\|\mathbf{v}\| = \sqrt{2^2 + (-1)^2 + 1^2} = \sqrt{6} \implies \mathbf{u} = \dfrac{1}{\sqrt{6}}\langle 2,\; -1,\; 1 \rangle`,
      String.raw`D_{\mathbf{u}} f(1, 2, 2) = \nabla f(1, 2, 2)\cdot \mathbf{u} = \dfrac{2(2) + 9(-1) + 15(1)}{\sqrt{6}} = \dfrac{10}{\sqrt{6}} = \dfrac{5\sqrt{6}}{3}`,
    ],
  },
];
