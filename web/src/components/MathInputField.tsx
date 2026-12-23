"use client";

import "mathlive";
import type { MathfieldElement } from "mathlive";
import { useEffect, useRef, type MutableRefObject } from "react";

type MathfieldElementCtor = typeof MathfieldElement;

function getMathfieldConstructor(): MathfieldElementCtor | undefined {
  if (typeof window === "undefined") return undefined;
  const registered = window.customElements?.get("math-field") as
    | MathfieldElementCtor
    | undefined;
  if (registered) return registered;
  return (globalThis as { MathfieldElement?: MathfieldElementCtor })
    .MathfieldElement;
}

export interface MathInputHandle {
  insertLatex: (snippet: string) => void;
  focus: () => void;
  clear: () => void;
}

export interface MathInputProps {
  value: string;
  onChange: (latex: string) => void;
  onSubmit: () => void;
  disabled?: boolean;
  ariaLabel?: string;
  controllerRef?: MutableRefObject<MathInputHandle | null>;
}

export default function MathInputField({
  value,
  onChange,
  onSubmit,
  disabled = false,
  ariaLabel = "Mathematical answer input",
  controllerRef,
}: MathInputProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mfRef = useRef<MathfieldElement | null>(null);
  const onChangeRef = useRef(onChange);
  const onSubmitRef = useRef(onSubmit);
  const initialValueRef = useRef(value);

  useEffect(() => {
    onChangeRef.current = onChange;
    onSubmitRef.current = onSubmit;
  }, [onChange, onSubmit]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const MathfieldCtor = getMathfieldConstructor();
    if (!MathfieldCtor) return;
    MathfieldCtor.fontsDirectory = null;
    MathfieldCtor.soundsDirectory = null;

    const mf = new MathfieldCtor();
    mf.className = "automata-mathfield";
    mf.mathVirtualKeyboardPolicy = "manual";
    mf.smartSuperscript = true;
    mf.setValue(initialValueRef.current, { silenceNotifications: true });

    const handleInput = () => onChangeRef.current(mf.value);
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
        event.preventDefault();
        onSubmitRef.current();
      }
    };

    mf.addEventListener("input", handleInput);
    mf.addEventListener("keydown", handleKeyDown);
    host.appendChild(mf);
    mfRef.current = mf;

    if (controllerRef) {
      controllerRef.current = {
        insertLatex: (snippet: string) => {
          mf.insert(snippet, { insertionMode: "replaceSelection", focus: true });
          onChangeRef.current(mf.value);
        },
        focus: () => mf.focus(),
        clear: () => {
          mf.setValue("", { silenceNotifications: true });
          onChangeRef.current("");
          mf.focus();
        },
      };
    }

    return () => {
      mf.removeEventListener("input", handleInput);
      mf.removeEventListener("keydown", handleKeyDown);
      mf.remove();
      mfRef.current = null;
      if (controllerRef) controllerRef.current = null;
    };
  }, [controllerRef]);

  useEffect(() => {
    const mf = mfRef.current;
    if (mf && mf.value !== value) {
      mf.setValue(value, { silenceNotifications: true });
    }
  }, [value]);

  useEffect(() => {
    const mf = mfRef.current;
    if (!mf) return;
    mf.disabled = disabled;
    mf.setAttribute("aria-label", ariaLabel);
  }, [disabled, ariaLabel]);

  return <div ref={hostRef} className="w-full" />;
}
