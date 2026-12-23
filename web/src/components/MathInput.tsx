"use client";

import dynamic from "next/dynamic";
import type { MathInputHandle, MathInputProps } from "./MathInputField";

export type { MathInputHandle, MathInputProps };

export const MathInput = dynamic(() => import("./MathInputField"), {
  ssr: false,
  loading: () => (
    <div
      aria-busy="true"
      className="flex h-14 w-full items-center rounded-[10px] border border-[#232736] bg-[#090A0E] px-4 text-sm text-[#8E96AB]"
    >
      Loading math editor…
    </div>
  ),
});
