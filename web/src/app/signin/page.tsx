import type { Metadata } from "next";
import { SignInPage } from "@/components/SignInPage";

export const metadata: Metadata = {
  title: "Sign in · AutoMATA",
  description:
    "Sign in to AutoMATA or create a guest account for Purdue MA 261 symbolic multivariate calculus practice.",
};

export default function SignInRoutePage() {
  return <SignInPage />;
}
