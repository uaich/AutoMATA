"use client";

import Link from "next/link";
import { useState } from "react";
import type { Problem } from "@/types/problem";
import { ExploreSearchBar } from "./ExploreSearchBar";
import { LoginModal } from "./LoginModal";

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
    question: "Do I need to log in before practicing?",
    answer:
      "No. You can explore and solve the full MA 261 problem archive immediately. Solved checkmarks persist automatically in your browser's local storage while cloud account sync is in development.",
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
    detail: "Chain rule derivatives, iterated integrals, and normalized directional derivatives verified modulo algebraic rearrangement.",
    sample: "−2s · e^(−s² − t²)",
  },
  {
    index: "02",
    title: "3D Gradient Vectors",
    detail: "Component-by-component symbolic checks with strict dimension validation so 2D and 3D vectors never confuse silently.",
    sample: "⟨16, 3, −12⟩",
  },
  {
    index: "03",
    title: "Implicit Equations",
    detail: "Non-zero constant-multiple equivalence for tangent planes and level surfaces while rejecting degenerate identities like 0 = 0.",
    sample: "3x − 2y + 5z = 9",
  },
];

export function LandingPage({ problems }: LandingPageProps) {
  const [loginOpen, setLoginOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(FAQ_ITEMS[0].id);

  return (
    <div id="top" className="min-h-screen bg-[#090A0E] text-[#F5F1E8]">
      {/* Full-viewport hero matching assets/designs/landingpage.png */}
      <section aria-label="AutoMATA entrance" className="flex h-svh min-h-[580px] flex-col">
        <header className="grid h-[72px] shrink-0 grid-cols-[1fr_auto_1fr] items-center bg-[#090A0E] px-4 sm:h-[78px] sm:px-10 lg:px-16">
          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-3.5 sm:gap-10 lg:gap-16"
          >
            <a
              href="#about"
              className="whitespace-nowrap text-[11px] font-medium tracking-[0.14em] text-[#DDD6C9] uppercase transition-colors hover:text-[#E5C87B] sm:text-[13px] sm:tracking-[0.18em]"
            >
              ABOUT US
            </a>
            <a
              href="#faq"
              className="whitespace-nowrap text-[11px] font-medium tracking-[0.14em] text-[#DDD6C9] uppercase transition-colors hover:text-[#E5C87B] sm:text-[13px] sm:tracking-[0.18em]"
            >
              FAQ
            </a>
          </nav>

          <Link
            href="/"
            className="font-display text-[1.45rem] font-semibold tracking-[0.2em] text-[#F5F1E8] uppercase transition-colors hover:text-[#E5C87B] sm:text-[2.05rem] sm:tracking-[0.25em] lg:text-[2.35rem]"
          >
            AUTOMATA
          </Link>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="cursor-pointer whitespace-nowrap text-xs font-medium tracking-[0.04em] text-[#DDD6C9] transition-colors hover:text-[#E5C87B] sm:text-[15px]"
            >
              Log in
            </button>
          </div>
        </header>

        {/* Crisp horizontal divider line separating top header from animated bookshelf */}
        <div
          aria-hidden="true"
          className="h-px w-full shrink-0 bg-gradient-to-r from-[#2E271E] via-[#C8A85A]/80 to-[#2E271E]"
        />

        {/* Area below the line: infinite smooth horizontal scroll of interiorbg */}
        <div className="relative flex-1 overflow-hidden bg-[#1A110A]">
          <div
            aria-hidden="true"
            className="automata-library-track"
          />

          {/* Subtle top/bottom atmospheric framing so shelves glow warmly and searchbar stays crisp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(9,10,14,0.42)_0%,rgba(9,10,14,0.04)_14%,rgba(9,10,14,0.08)_64%,rgba(9,10,14,0.72)_100%)]"
          />

          {/* Bottom-centered \searchbar Explore control */}
          <div className="absolute bottom-8 left-1/2 z-20 -translate-x-1/2 sm:bottom-11">
            <ExploreSearchBar problems={problems} />
          </div>
        </div>
      </section>

      {/* Below-the-fold About Us section */}
      <section
        id="about"
        aria-labelledby="about-heading"
        className="border-t border-[#232736] bg-[#090A0E] px-6 py-20 sm:px-10 lg:px-16 lg:py-28"
      >
        <div className="mx-auto max-w-5xl">
          <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-end">
            <div>
              <p className="font-mono text-xs tracking-[0.2em] text-[#C8A85A] uppercase">
                About Us · Purdue MA 261
              </p>
              <h2
                id="about-heading"
                className="mt-3 font-display text-4xl font-semibold tracking-[0.02em] text-[#F5F1E8] sm:text-5xl"
              >
                An unhurried archive for symbolic multivariate calculus.
              </h2>
            </div>

            <div className="space-y-5 text-sm leading-relaxed text-[#B8B2A6] sm:text-[15px]">
              <p>
                AutoMATA was built for Purdue MA 261 students preparing for exams where form varies
                but mathematical truth does not. Enter expressions, gradient vectors, and tangent
                planes in natural LaTeX with MathLive and verify equivalence immediately against
                our SymPy engine.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/practice"
                  className="inline-flex items-center gap-2 rounded-lg border border-[#C8A85A]/60 bg-[#C8A85A]/15 px-4 py-2.5 text-sm font-medium text-[#E5C87B] transition-colors hover:bg-[#C8A85A]/25"
                >
                  <span>Enter MA 261 Practice</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <span className="font-mono text-xs text-[#8E96AB]">
                  {problems.length} verified problems · MathLive · KaTeX · SymPy
                </span>
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {CAPABILITIES.map((item) => (
              <article
                key={item.index}
                className="flex flex-col justify-between rounded-xl border border-[#232736] bg-[#11131A] p-6"
              >
                <div>
                  <span className="font-mono text-xs text-[#C8A85A]">{item.index}</span>
                  <h3 className="mt-3 text-base font-semibold tracking-tight text-[#F5F1E8]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#9C978B]">
                    {item.detail}
                  </p>
                </div>
                <div className="mt-6 rounded-lg border border-[#232736] bg-[#090A0E] px-3.5 py-2.5 font-mono text-xs text-[#DFC278]">
                  {item.sample}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Below-the-fold FAQ section */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="border-t border-[#232736] bg-[#0D0F15] px-6 py-20 sm:px-10 lg:px-16 lg:py-24"
      >
        <div className="mx-auto max-w-3xl">
          <p className="font-mono text-xs tracking-[0.2em] text-[#C8A85A] uppercase">
            Frequently Asked Questions
          </p>
          <h2
            id="faq-heading"
            className="mt-3 font-display text-4xl font-semibold tracking-[0.02em] text-[#F5F1E8] sm:text-5xl"
          >
            How the archive works.
          </h2>

          <div className="mt-10 divide-y divide-[#232736] border-y border-[#232736]">
            {FAQ_ITEMS.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left transition-colors hover:text-[#E5C87B]"
                  >
                    <span className="text-base font-medium text-[#F5F1E8]">
                      {item.question}
                    </span>
                    <span
                      aria-hidden="true"
                      className="font-mono text-lg leading-none text-[#C8A85A]"
                    >
                      {isOpen ? "−" : "+"}
                    </span>
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="pb-5 pr-8 text-sm leading-relaxed text-[#B2ACA0]"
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

      <footer className="border-t border-[#232736] bg-[#090A0E] px-6 py-8 sm:px-10 lg:px-16">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 text-xs text-[#8E96AB]">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-semibold tracking-[0.2em] text-[#F5F1E8] uppercase">
              AUTOMATA
            </span>
            <span aria-hidden="true" className="text-[#232736]">
              ·
            </span>
            <span>Purdue MA 261 Symbolic Practice</span>
          </div>

          <div className="flex items-center gap-6">
            <a href="#top" className="transition-colors hover:text-[#E5C87B]">
              Top
            </a>
            <a href="#about" className="transition-colors hover:text-[#E5C87B]">
              About Us
            </a>
            <a href="#faq" className="transition-colors hover:text-[#E5C87B]">
              FAQ
            </a>
            <Link href="/practice" className="text-[#DFC278] transition-colors hover:text-[#F5F1E8]">
              Practice →
            </Link>
          </div>
        </div>
      </footer>

      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
    </div>
  );
}
