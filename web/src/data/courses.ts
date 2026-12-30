export type CourseSubject = "calculus" | "java" | "python" | "custom";

export type CourseStatus = "live" | "coming-soon";

export type CoursePreviewKind =
  | "calc-gradient"
  | "calc-integral"
  | "java-oop"
  | "java-ds"
  | "python-core"
  | "python-sympy"
  | "python-numpy"
  | "python-async"
  | "custom";

export interface Course {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  instructor: string;
  subject: CourseSubject;
  status: CourseStatus;
  href: string | null;
  previewKind: CoursePreviewKind;
  thumbnailUrl?: string | null;
  difficulty?: "beginner" | "intermediate" | "advanced";
  isUserCreated?: boolean;
  description: string;
  topics: string[];
  keywords: string[];
}

export const DEFAULT_SAVED_COURSE_IDS: readonly string[] = [
  "ma261-multivariate-calculus",
];

/**
 * 8-card course grid matching assets/designs/Dashboard.png:
 *   Row 1: Multivariate Calculus, Java Programming, Python Programming, Python Programming
 *   Row 2: Multivariate Calculus, Java Programming, Python Programming, Python Programming
 */
export const COURSES: Course[] = [
  {
    id: "ma261-multivariate-calculus",
    code: "MA 261",
    title: "Multivariate Calculus",
    subtitle: "Partials, Gradients & Tangent Planes",
    instructor: "AutoMATA Math Staff",
    subject: "calculus",
    status: "live",
    href: "/practice",
    previewKind: "calc-gradient",
    description:
      "Practice Purdue MA 261 problems in MathLive LaTeX with instant SymPy symbolic equivalence grading.",
    topics: [
      "Multivariable Chain Rule",
      "Gradient Vectors",
      "Tangent Planes",
      "Directional Derivatives",
    ],
    keywords: [
      "math",
      "calculus",
      "purdue",
      "ma261",
      "ma 261",
      "partial",
      "derivative",
      "gradient",
      "tangent",
      "vector",
      "sympy",
    ],
  },
  {
    id: "cs180-java-oop",
    code: "CS 180",
    title: "Java Programming",
    subtitle: "Classes, Interfaces & OOP Design",
    instructor: "AutoMATA CS Staff",
    subject: "java",
    status: "coming-soon",
    href: null,
    previewKind: "java-oop",
    description:
      "Build fluency with Java types, encapsulation, inheritance, and clean object-oriented problem solving.",
    topics: [
      "Classes & Constructors",
      "Interfaces & Polymorphism",
      "Generics",
      "Exception Handling",
    ],
    keywords: ["java", "oop", "cs180", "cs 180", "object", "programming", "class"],
  },
  {
    id: "py101-python-core",
    code: "PY 101",
    title: "Python Programming",
    subtitle: "Core Syntax, Functions & Collections",
    instructor: "AutoMATA CS Staff",
    subject: "python",
    status: "coming-soon",
    href: null,
    previewKind: "python-core",
    description:
      "Write concise, readable Python covering lists, dictionaries, comprehensions, and modular functions.",
    topics: [
      "Control Flow & Loops",
      "Functions & Scope",
      "Lists, Sets & Dicts",
      "Comprehensions",
    ],
    keywords: ["python", "basics", "foundations", "programming", "scripting", "py101"],
  },
  {
    id: "py201-python-sympy",
    code: "PY 201",
    title: "Python Programming",
    subtitle: "Symbolic Math & SymPy",
    instructor: "AutoMATA Math & CS Staff",
    subject: "python",
    status: "coming-soon",
    href: null,
    previewKind: "python-sympy",
    description:
      "Use Python and SymPy to differentiate, integrate, simplify, and verify calculus expressions programmatically.",
    topics: [
      "Symbolic Expressions",
      "Partial Differentiation",
      "Multiple Integrals",
      "Equation Solving",
    ],
    keywords: ["python", "sympy", "calculus", "symbolic", "math", "py201", "programming"],
  },
  {
    id: "ma261-double-integrals",
    code: "MA 261",
    title: "Multivariate Calculus",
    subtitle: "Multiple Integrals & Order Reversal",
    instructor: "AutoMATA Math Staff",
    subject: "calculus",
    status: "live",
    href: "/practice?problem=ma261-04-double-integral",
    previewKind: "calc-integral",
    description:
      "Jump directly into MA 261 iterated integration and region sketching with step-by-step KaTeX derivations.",
    topics: [
      "Iterated Integrals",
      "Reversing Integration Order",
      "General Regions",
      "u-Substitution",
    ],
    keywords: [
      "math",
      "calculus",
      "purdue",
      "ma261",
      "ma 261",
      "integral",
      "double",
      "order",
      "region",
      "area",
    ],
  },
  {
    id: "cs251-java-data-structures",
    code: "CS 251",
    title: "Java Programming",
    subtitle: "Data Structures & Algorithms",
    instructor: "AutoMATA CS Staff",
    subject: "java",
    status: "coming-soon",
    href: null,
    previewKind: "java-ds",
    description:
      "Practice implementing linked lists, trees, heaps, hash maps, and graph traversals in modern Java.",
    topics: [
      "Linked Lists & Stacks",
      "Binary Search Trees",
      "Hash Tables",
      "Graph Traversals",
    ],
    keywords: [
      "java",
      "algorithms",
      "data structures",
      "cs251",
      "cs 251",
      "trees",
      "graphs",
      "programming",
    ],
  },
  {
    id: "py210-python-numpy",
    code: "PY 210",
    title: "Python Programming",
    subtitle: "NumPy & Linear Algebra",
    instructor: "AutoMATA Math & CS Staff",
    subject: "python",
    status: "coming-soon",
    href: null,
    previewKind: "python-numpy",
    description:
      "Explore vectorized array computation, matrices, eigenvalues, and numerical approximations with NumPy.",
    topics: [
      "Array Broadcasting",
      "Matrix Operations",
      "Eigenvalues & Vectors",
      "Least Squares",
    ],
    keywords: [
      "python",
      "numpy",
      "linear algebra",
      "matrices",
      "eigenvalue",
      "data",
      "py210",
    ],
  },
  {
    id: "py240-python-automation",
    code: "PY 240",
    title: "Python Programming",
    subtitle: "APIs, Testing & Async Services",
    instructor: "AutoMATA CS Staff",
    subject: "python",
    status: "coming-soon",
    href: null,
    previewKind: "python-async",
    description:
      "Build reliable Python web backends with FastAPI, async handlers, typed schemas, and automated tests.",
    topics: [
      "FastAPI Endpoints",
      "Async & Await",
      "Pydantic Validation",
      "Pytest Suites",
    ],
    keywords: [
      "python",
      "fastapi",
      "async",
      "api",
      "testing",
      "automation",
      "backend",
      "py240",
    ],
  },
];
