import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

interface AuthSplitLayoutProps {
  headingId: string;
  heading: string;
  eyebrow?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  imageSrc?: string;
  imageAlt?: string;
}

const DEFAULT_IMAGE_SRC = "/images/libraryllobby.jpg";
const DEFAULT_IMAGE_ALT =
  "Grand classical library hall with vaulted ceilings, warm brass study lamps, mezzanine galleries, and wooden bookcases";

export function AuthSplitLayout({
  headingId,
  heading,
  eyebrow,
  subtitle,
  children,
  footer,
  imageSrc = DEFAULT_IMAGE_SRC,
  imageAlt = DEFAULT_IMAGE_ALT,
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
              className="font-landing group -ml-1 inline-flex min-h-[44px] items-center gap-2 px-1 text-xs font-medium tracking-[0.2em] text-[#A1A6B3] uppercase transition-colors hover:text-[#F5F1E8]"
            >
              <span
                aria-hidden="true"
                className="transition-transform duration-150 group-hover:-translate-x-0.5"
              >
                ←
              </span>
              <span>AUTOMATA</span>
            </Link>

            {eyebrow && <div className="mt-4">{eyebrow}</div>}

            <h1
              id={headingId}
              className={`font-landing ${eyebrow ? "mt-5" : "mt-4"} text-[2.15rem] leading-[1.15] font-bold tracking-[-0.02em] text-[#F5F1E8] sm:text-[2.5rem]`}
            >
              {heading}
            </h1>

            {subtitle && (
              <p className="mt-3 text-[15px] leading-[1.68] text-[#A1A6B3]">{subtitle}</p>
            )}

            {children}
          </div>

          {footer && <div className="mt-8 pt-4 lg:mt-10">{footer}</div>}
        </section>

        {/* Right borderless architectural library panel */}
        <aside
          aria-label="AutoMATA library hall"
          className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#292A2E] bg-[#121316] sm:aspect-[16/9] lg:aspect-auto lg:min-h-full"
        >
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            priority
            unoptimized
            sizes="(min-width: 1024px) 57vw, 100vw"
            className="object-cover object-center"
          />
        </aside>
      </div>
    </main>
  );
}
