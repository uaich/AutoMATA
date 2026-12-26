import type { Metadata } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AutoMATA · Purdue MA 261 Exam Practice",
  description:
    "Symbolic multivariate calculus practice for Purdue MA 261 powered by MathLive, KaTeX, and SymPy.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark scroll-smooth">
      <body
        className={`${cormorant.variable} ${geistSans.variable} ${geistMono.variable} min-h-screen bg-[#090A0E] text-[#F3F4F6] antialiased selection:bg-[#C8A85A]/30 selection:text-[#F3F4F6]`}
      >
        {children}
      </body>
    </html>
  );
}
