"use client";

import Link from "next/link";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, fieldErrors, forgotSchema } from "@/lib/validation/auth";
import { Field, FormAlert, SubmitButton } from "@/components/auth/fields";

export function ForgotForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | undefined>();
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    const parsed = forgotSchema.safeParse({ email });
    if (!parsed.success) return setError(fieldErrors(parsed.error).email);
    setError(undefined);
    setBusy(true);
    const res = await authClient.requestPasswordReset({ email: parsed.data.email, redirectTo: "/reset-password" });
    setBusy(false);
    if (res.error) return setAlert(authErrorMessage(res.error.code, res.error.status));
    setSentTo(parsed.data.email);
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-card border border-gold-line bg-white p-5 shadow-gold">
        <b className="text-lg">Check your email 💌</b>
        <p className="leading-relaxed text-muted-ink">
          If there&apos;s an account for <b className="text-ink">{sentTo}</b>, we&apos;ve sent a link to choose a new
          password. It works for 1 hour. Check your spam folder too.
        </p>
        <Link href="/sign-in" className="inline-flex min-h-11 items-center self-start font-bold text-kandyan-red underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nimali@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error}
        />
        {alert && <FormAlert>{alert}</FormAlert>}
        <SubmitButton busy={busy} busyText="Sending…">
          Email me a reset link
        </SubmitButton>
      </form>
      <Link href="/sign-in" className="inline-flex min-h-11 items-center justify-center font-bold text-kandyan-red underline">
        Back to sign in
      </Link>
    </div>
  );
}
