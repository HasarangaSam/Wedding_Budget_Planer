import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { authErrorMessage } from "@/lib/validation/auth";
import { ResetForm } from "./ResetForm";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage(props: PageProps<"/reset-password">) {
  const { token, error } = await props.searchParams;
  const valid = typeof token === "string" && token.length > 0 && !error;

  return (
    <AuthShell
      image="/images/mate-till.webp"
      imageAlt="Mate the elephant guarding the wedding money box"
      title="Choose a new password"
      intro={valid ? "Pick something you'll remember. You'll sign in with it next." : authErrorMessage("INVALID_TOKEN")}
    >
      {valid ? (
        <ResetForm token={token} />
      ) : (
        <Link
          href="/forgot-password"
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-kandyan-red px-6 text-[17px] font-bold text-white"
        >
          Send me a new link
        </Link>
      )}
    </AuthShell>
  );
}
