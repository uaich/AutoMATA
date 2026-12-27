import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetPasswordPage } from "@/components/ResetPasswordPage";
import { ResetPasswordRouteClient } from "@/components/ResetPasswordRouteClient";

export const metadata: Metadata = {
  title: "Reset password · AutoMATA",
  description:
    "Choose a new password for your AutoMATA account.",
};

export default function ResetPasswordRoutePage() {
  return (
    <Suspense fallback={<ResetPasswordPage />}>
      <ResetPasswordRouteClient />
    </Suspense>
  );
}
