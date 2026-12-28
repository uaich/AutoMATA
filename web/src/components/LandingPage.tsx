"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuthUser } from "@/lib/useAuthUser";
import type { Problem } from "@/types/problem";

interface LandingPageProps {
  problems: Problem[];
}

const FAQ_ITEMS = [
  {
    id: "symbolic-grading",
    question: "How does AutoMATA verify my mathematical answers?",
    answer:
      "Every submission is normalized from MathLive LaTeX and evaluated by a Python FastAPI + SymPy grading backend. Because it checks symbolic equivalence with numerical domain sampling as a safeguard, algebraically equivalent answers—such as (1/3)(e^8 − 1) and (e^8 − 1)/3, or scaled tangent plane equations like 6x − 4y + 10z = 18 and 3x − 2y + 5z = 9—are graded accurately without brittle string matching.",
  },
  {
    id: "answer-formats",
    question: "Which answer formats are supported for Purdue MA 261?",
    answer:
      "AutoMATA grades scalar expressions, 3D vectors (entered with ⟨a, b, c⟩ or <a, b, c>), and implicit or explicit equations containing =. Each problem displays its expected format badge and echoes back the canonical SymPy interpretation of what you entered.",
  },
  {
    id: "progress-saving",
    question: "Do I need an account before practicing?",
    answer:
      "Yes. Sign in with your university account (for .edu emails) or create a non-.edu guest account to access the MA 261 practice workspace.",
  },
  {
    id: "math-input",
    question: "How do I type multivariable calculus notation quickly?",
    answer:
      "The practice workspace uses a live MathLive equation editor with LaTeX keyboard shortcuts, a quick-insert bar for fractions, radicals, exponentials, and vector brackets, and Ctrl/⌘ + Enter for instant submission.",
  },
];

const CAPABILITIES = [
  {
    index: "01",
    title: "Symbolic Expressions",
    detail:
      "Chain rule derivatives, iterated integrals, and normalized directional derivatives verified modulo algebraic rearrangement.",
    sample: "−2s · e^(−s² − t²)",
  },
  {
    index: "02",
    title: "3D Gradient Vectors",
    detail:
      "Component-by-component symbolic checks with strict dimension validation so 2D and 3D vectors never confuse silently.",
    sample: "⟨16, 3, −12⟩",
  },
  {
    index: "03",
    title: "Implicit Equations",
    detail:
      "Non-zero constant-multiple equivalence for tangent planes and level surfaces while rejecting degenerate identities like 0 = 0.",
    sample: "3x − 2y + 5z = 9",
  },
];

export function LandingPage({ problems }: LandingPageProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);
  const { user, signOut } = useAuthUser();

  return (
    <div id="top" className="font-landing min-h-screen bg-[#090A0E] text-[#F5F1E8]">
      {/* Full-viewport hero matching assets/designs/landingpage.png */}
      <section aria-label="AutoMATA entrance" className="flex h-svh min-h-[580px] flex-col">
        <header className="flex h-[74px] shrink-0 items-center justify-between gap-2 bg-[#090A0E] px-4 sm:grid sm:h-[86px] sm:grid-cols-[1fr_auto_1fr] sm:px-10 lg:px-16">
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-1 sm:gap-8 lg:gap-14"
          >
            <a
              href="#about"
              className="inline-flex min-h-[44px] items-center px-1 whitespace-nowrap text-[10px] font-medium tracking-[0.1em] text-[#D1D5DB] uppercase transition-colors hover:text-white sm:text-[13px] sm:tracking-[0.16em]"
            >
              ABOUT US
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1 whitespace-nowrap text-[10px] font-medium tracking-[0.1em] text-[#D1D5DB] uppercase transition-colors hover:text-white sm:text-[13px] sm:tracking-[0.16em]"
            >
              FAQ
            </a>
          </nav>

          <Link
            href="/"
            className="inline-flex min-h-[44px] flex-col items-center justify-center px-1 text-center transition-colors hover:text-[#D8DBE0]"
          >
            <span className="text-[1.15rem] leading-[1.1] font-bold tracking-[0.14em] text-[#F5F1E8] uppercase sm:text-[1.85rem] sm:tracking-[0.22em] lg:text-[2.1rem]">
              AUTOMATA
            </span>
            <span className="mt-1 text-[9px] leading-none font-normal tracking-[0.08em] text-[#9DA3B2] uppercase sm:text-[10px] sm:tracking-[0.16em]">
              <span className="sm:hidden">Purdue MA 261 Calculus</span>
              <span className="hidden sm:inline">Purdue MA 261 · Symbolic Calculus Practice</span>
            </span>
          </Link>

          <div className="flex justify-end">
            {user ? (
              <button
                type="button"
                onClick={() => void signOut()}
                title={user.email ? `Signed in as ${user.email}` : "Sign out"}
                className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-end px-1 whitespace-nowrap text-[11px] font-medium tracking-[0.02em] text-[#D1D5DB] transition-colors hover:text-white sm:text-[15px]"
              >
                Sign out
              </button>
            ) : (
              <Link
                href="/signin"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-end px-1 whitespace-nowrap text-[11px] font-medium tracking-[0.02em] text-[#D1D5DB] transition-colors hover:text-white sm:text-[15px]"
              >
                Log in
              </Link>
            )}
          </div>
        </header>

        {/* Flat solid horizontal divider line separating top header from animated bookshelf */}
        <div aria-hidden="true" className="h-px w-full shrink-0 bg-[#8E96AB]" />

        {/* Area below the line: infinite smooth horizontal scroll of interiorbg */}
        <div className="relative flex-1 overflow-hidden bg-[#1A110A]">
          <div aria-hidden="true" className="automata-library-track" />

          {/* Bottom-centered translucent light-gray Explore button blending with the shelves */}
          <div className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 sm:bottom-11">
            <Link
              href="/practice"
              aria-label="Explore Purdue MA 261 practice problems"
              className="inline-flex h-[52px] min-w-[216px] items-center justify-center rounded-xl border-0 bg-[#D8DBE0]/65 px-10 text-base font-medium tracking-[0.04em] text-[#090A0E] backdrop-blur-[2px] transition-colors duration-150 hover:bg-[#B6BBC5]/78 active:bg-[#A2A8B4]/84 sm:min-w-[252px] sm:text-[17px]"
            >
              Explore
            </Link>
          </div>
        </div>
      </section>

      {/* Below-the-fold About Us section */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="bg-[#090A0E] px-6 pt-24 pb-14 sm:px-10 sm:pt-32 sm:pb-16 lg:px-16 lg:pt-40 lg:pb-20"
      >
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <div>
              <p className="text-xs font-medium tracking-[0.18em] text-[#9DA3B2] uppercase">
                About Us · Purdue MA 261
              </p>
              <h2
                id="about-heading"
                className="mt-3 text-[2.25rem] leading-[1.12] font-bold tracking-[-0.025em] text-[#F5F1E8] sm:text-[2.75rem] lg:text-[3.25rem]"
              >
                Practice Purdue MA 261 with instant symbolic grading.
              </h2>
            </div>

            <div className="space-y-6">
              <p className="text-[15px] leading-[1.7] font-normal text-[#B2B7C4]">
                Write expressions, gradient vectors, and tangent plane equations in MathLive LaTeX
                and verify symbolic equivalence immediately with SymPy.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/practice"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border-0 bg-[#D8DBE0] px-5 py-2.5 text-sm font-semibold text-[#090A0E] transition-colors hover:bg-[#BEC3CC] active:bg-[#ACB2BD]"
                >
                  <span>Solve MA 261 Problems</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <span className="text-xs text-[#8E96AB]">
                  {problems.length} verified problems · MathLive · KaTeX · SymPy
                </span>
              </div>
            </div>
          </div>

          <div className="mt-16 grid gap-5 md:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <article
                key={item.index}
                className="flex flex-col justify-between rounded-xl bg-[#13161E] p-6"
              >
                <div>
                  <span className="font-mono text-xs text-[#9DA3B2]">{item.index}</span>
                  <h3 className="mt-3 text-xl leading-[1.25] font-semibold tracking-[-0.015em] text-[#F5F1E8]">
                    {item.title}
                  </h3>
                  <p className="mt-2.5 text-[15px] leading-[1.7] font-normal text-[#9DA3B2]">
                    {item.detail}
                  </p>
                </div>
                <div className="mt-6 rounded-lg bg-[#090A0E] px-3.5 py-2.5 font-mono text-xs text-[#D8DBE0]">
                  {item.sample}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Below-the-fold FAQ section (same cohesive #090A0E canvas, varied vertical cadence) */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="bg-[#090A0E] px-6 pt-10 pb-24 sm:px-10 sm:pt-12 sm:pb-28 lg:px-16 lg:pt-14 lg:pb-36"
      >
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-medium tracking-[0.18em] text-[#9DA3B2] uppercase">
            Frequently Asked Questions
          </p>
          <h2
            id="faq-heading"
            className="mt-3 text-[2.25rem] leading-[1.12] font-bold tracking-[-0.025em] text-[#F5F1E8] sm:text-[2.75rem] lg:text-[3.25rem]"
          >
            Questions about symbolic grading and notation.
          </h2>

          <div className="mt-10 space-y-3">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="rounded-xl bg-[#13161E] transition-colors">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 rounded-xl px-5 py-4 text-left transition-colors hover:bg-[#1A1E29]"
                  >
                    <span className="text-[17px] leading-[1.3] font-semibold tracking-[-0.01em] text-[#F5F1E8]">
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-lg leading-none text-[#D8DBE0]"
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="px-5 pb-5 pr-10 text-[15px] leading-[1.7] font-normal text-[#B2B7C4]"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="bg-[#090A0E] px-6 py-8 sm:px-10 sm:py-10 lg:px-16">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 text-xs text-[#8E96AB]">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold tracking-[0.18em] text-[#F5F1E8] uppercase">
              AUTOMATA
            </span>
            <span aria-hidden="true" className="text-[#3A3F52]">
              ·
            </span>
            <span>Purdue MA 261 Symbolic Practice</span>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            <a
              href="#top"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1.5 transition-colors hover:text-white"
            >
              Top
            </a>
            <a
              href="#about"
              className="inline-flex min-h-[44px] items-center px-1.5 transition-colors hover:text-white"
            >
              About Us
            </a>
            <a
              href="#faq"
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-1.5 transition-colors hover:text-white"
            >
              FAQ
            </a>
            <Link
              href="/practice"
              className="inline-flex min-h-[44px] items-center px-1.5 font-medium text-[#D8DBE0] transition-colors hover:text-white"
            >
              Start MA 261 Practice →
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
