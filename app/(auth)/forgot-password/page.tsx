import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotForm } from "./ForgotForm";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      image="/images/mate-oops.webp"
      imageAlt="Mate the elephant looking a little puzzled"
      title="Forgot your password?"
      intro="No worries. Tell us your email and we'll send you a link to choose a new one."
    >
      <ForgotForm />
    </AuthShell>
  );
}
