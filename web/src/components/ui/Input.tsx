import type { InputHTMLAttributes, Ref } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  ref?: Ref<HTMLInputElement>;
}

export function Input({ className = "", ...props }: InputProps) {
  return <input className={`ui-input h-10 w-full px-3 text-sm ${className}`.trim()} {...props} />;
}
