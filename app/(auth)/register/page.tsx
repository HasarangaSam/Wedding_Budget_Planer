import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { googleEnabled } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { safeNext } from "@/lib/safe-next";
import { RegisterForm } from "./RegisterForm";

export const metadata: Metadata = { title: "Create your account" };

export default async function RegisterPage(props: PageProps<"/register">) {
  const { next } = await props.searchParams;
  const target = safeNext(typeof next === "string" ? next : undefined);
  if (await getSession()) redirect(target);

  return (
    <AuthShell
      image="/images/mate-start.webp"
      imageAlt="Mate the elephant ready to start planning"
      title="Let's plan your wedding"
      intro="Create your free account. It takes less than a minute."
    >
      <RegisterForm next={target} googleEnabled={googleEnabled} />
    </AuthShell>
  );
}
