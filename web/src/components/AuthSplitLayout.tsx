import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthSplitLayoutProps {
  headingId: string;
  heading: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthSplitLayout({
  headingId,
  heading,
  subtitle,
  children,
  footer,
}: AuthSplitLayoutProps) {
  return (
    <main className="min-h-svh w-full bg-[#090A0E] text-[#F5F1E8]">
      <div className="mx-auto grid min-h-svh w-full max-w-[1600px] grid-cols-1 gap-8 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[minmax(360px,43%)_1fr] lg:gap-12 lg:px-10 lg:py-9 xl:gap-14 xl:px-12 xl:py-11">
        {/* Left auth column */}
        <section
          aria-labelledby={headingId}
          className="flex min-w-0 flex-col justify-between lg:py-1"
        >
          <div className="w-full max-w-[460px]">
            <Link
              href="/"
              className="font-landing group inline-flex items-center gap-2 text-xs font-medium tracking-[0.2em] text-[#A7A093] uppercase transition-colors hover:text-[#E5C87B]"
            >
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:-translate-x-0.5"
              >
                ←
              </span>
              <span>AUTOMATA</span>
            </Link>

            <h1
              id={headingId}
              className="font-landing mt-6 text-[2rem] leading-tight font-semibold tracking-[-0.01em] text-[#F5F1E8] sm:text-[2.25rem]"
            >
              {heading}
            </h1>

            {subtitle && (
              <p className="mt-2.5 text-sm leading-relaxed text-[#A7A093]">{subtitle}</p>
            )}

            {children}
          </div>

          {footer && <div className="mt-8 pt-4 lg:mt-10">{footer}</div>}
        </section>

        {/* Right framed architectural library panel */}
        <aside
          aria-label="AutoMATA library hall"
          className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-[#C8A85A]/45 bg-[#11131A] shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:aspect-[16/9] lg:aspect-auto lg:min-h-full lg:rounded-3xl"
        >
          <Image
            src="/images/libraryllobby.jpg"
            alt="Grand classical library hall with vaulted ceilings, warm brass study lamps, mezzanine galleries, and wooden bookcases"
            fill
            priority
            unoptimized
            sizes="(min-width: 1024px) 57vw, 100vw"
            className="object-cover object-center"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-inset ring-[#F5F1E8]/10"
          />
        </aside>
      </div>
    </main>
  );
}
