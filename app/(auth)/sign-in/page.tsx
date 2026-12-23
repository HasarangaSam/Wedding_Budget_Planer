import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";
import { SignInForm } from "./SignInForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage(props: PageProps<"/sign-in">) {
  const { next, reset } = await props.searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  if (await getSession()) redirect(target);

  return (
    <AuthShell
      image="/images/mate-wave.webp"
      imageAlt="Mate the elephant waving hello"
      title="Welcome back to your wedding plan"
      intro="Sign in with your email and password."
    >
      <SignInForm next={target} googleEnabled={googleEnabled} passwordChanged={reset === "done"} />
    </AuthShell>
  );
}
