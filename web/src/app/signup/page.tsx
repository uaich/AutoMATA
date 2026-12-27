import type { Metadata } from "next";
import { SignUpPage } from "@/components/SignUpPage";

export const metadata: Metadata = {
  title: "Sign up · AutoMATA",
  description:
    "Create an AutoMATA guest account for Purdue MA 261 symbolic multivariate calculus practice.",
};

export default function SignUpRoutePage() {
  return <SignUpPage />;
}
