import type { Metadata } from "next";
import { ForgotPasswordPage } from "@/components/ForgotPasswordPage";

export const metadata: Metadata = {
  title: "Forgot password · AutoMATA",
  description:
    "Request a password reset link for your AutoMATA account.",
};

export default function ForgotPasswordRoutePage() {
  return <ForgotPasswordPage />;
}
