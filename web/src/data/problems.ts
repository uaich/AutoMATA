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
];
