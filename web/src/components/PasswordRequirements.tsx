"use client";

import { getPasswordRequirements } from "@/lib/auth";

interface PasswordRequirementsProps {
  id: string;
  password: string;
  showMissingAsError?: boolean;
}

export function PasswordRequirements({
  id,
  password,
  showMissingAsError = false,
}: PasswordRequirementsProps) {
  const requirements = getPasswordRequirements(password);
  const hasInput = password.length > 0;

  return (
    <div id={id} aria-live="polite" className="mt-2.5 px-1">
      <p className="text-xs leading-relaxed text-[#9DA3B2]">
        Password must be at least 8 characters, including an uppercase letter, a lowercase letter,
        a number, and a symbol.
      </p>

      <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2">
        {requirements.map((rule) => {
          const isMissingAfterInput = (hasInput || showMissingAsError) && !rule.met;
          const iconColor = rule.met
            ? "text-emerald-400"
            : isMissingAfterInput
              ? "text-[#F3B4B4]"
              : "text-[#636B82]";
          const textColor = rule.met
            ? "text-emerald-300"
            : isMissingAfterInput
              ? "text-[#F3B4B4]"
              : "text-[#8E96AB]";

          return (
            <li
              key={rule.key}
              data-requirement={rule.key}
              data-met={rule.met ? "true" : "false"}
              className={`flex items-center gap-2 text-xs transition-colors ${textColor}`}
            >
              <span
                aria-hidden="true"
                className={`inline-flex w-3.5 shrink-0 items-center justify-center font-mono text-xs leading-none ${iconColor}`}
              >
                {rule.met ? "✓" : isMissingAfterInput ? "×" : "•"}
              </span>
              <span>{rule.label}</span>
              <span className="sr-only">{rule.met ? "(met)" : "(not met)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
