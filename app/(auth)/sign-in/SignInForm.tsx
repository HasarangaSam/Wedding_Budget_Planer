"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, fieldErrors, signInSchema, type FieldErrors } from "@/lib/validation/auth";
import { Field, FormAlert, PasswordField, SubmitButton } from "@/components/auth/fields";
import { GoogleButton } from "@/components/auth/GoogleButton";

export function SignInForm({
  next,
  googleEnabled,
  passwordChanged,
}: {
  next: string;
  googleEnabled: boolean;
  passwordChanged: boolean;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    const parsed = signInSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await authClient.signIn.email({ ...parsed.data, rememberMe: true });
    if (error) {
      setBusy(false);
      return setAlert(authErrorMessage(error.code, error.status));
    }
    router.replace(next);
    router.refresh();
  }

  const qs = next !== "/home" ? `?next=${encodeURIComponent(next)}` : "";

  return (
    <div className="flex flex-col gap-4">
      {passwordChanged && (
        <p role="status" className="rounded-2xl border border-betel-green/30 bg-green-soft px-4 py-3 font-bold text-green-ink">
          Your password is changed. Sign in with the new one.
        </p>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Field
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nimali@example.com"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          error={errors.email}
        />
        <div className="flex flex-col gap-1">
          <PasswordField
            label="Password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={errors.password}
          />
          <Link
            href="/forgot-password"
            className="inline-flex min-h-11 items-center self-end text-[15px] font-bold text-kandyan-red underline-offset-4 hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        {alert && <FormAlert>{alert}</FormAlert>}
        <SubmitButton busy={busy} busyText="Signing in…">
          Sign in
        </SubmitButton>
      </form>

      {googleEnabled && <GoogleButton next={next} />}

      <p className="text-center text-[16px] text-muted-ink">
        New to MangalaMate?{" "}
        <Link href={`/register${qs}`} className="inline-flex min-h-11 items-center font-bold text-kandyan-red underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
