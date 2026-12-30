import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";
type ButtonSize = "default" | "sm" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const sizeClasses: Record<ButtonSize, string> = {
  default: "min-h-10 px-4",
  sm: "min-h-9 px-3 text-xs",
  lg: "min-h-11 px-5",
};

export function Button({ variant = "primary", size = "default", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`ui-button ui-button-${variant} ${sizeClasses[size]} ${className}`.trim()} {...props} />;
}
