"use client";

import { useSearchParams } from "next/navigation";
import { ResetPasswordPage } from "./ResetPasswordPage";

export function ResetPasswordRouteClient() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? undefined;
  return <ResetPasswordPage initialEmail={email} />;
}
