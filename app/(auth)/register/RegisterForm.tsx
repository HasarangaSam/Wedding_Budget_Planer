"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, fieldErrors, PASSWORD_MIN, registerSchema, type FieldErrors } from "@/lib/validation/auth";
import { Field, FormAlert, PasswordField, SubmitButton } from "@/components/auth/fields";

export function RegisterForm({ next }: { next: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    const parsed = registerSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { firstName, lastName, email, password } = parsed.data;
    const { error } = await authClient.signUp.email({
      email,
      password,
      name: `${firstName} ${lastName}`,
      firstName,
      lastName,
    });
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
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div className="grid gap-4 min-[400px]:grid-cols-2">
          <Field
            label="First name"
            autoComplete="given-name"
            autoCapitalize="words"
            placeholder="Nimali"
            value={form.firstName}
            onChange={set("firstName")}
            error={errors.firstName}
          />
          <Field
            label="Last name"
            autoComplete="family-name"
            autoCapitalize="words"
            placeholder="Perera"
            value={form.lastName}
            onChange={set("lastName")}
            error={errors.lastName}
          />
        </div>
        <Field
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="nimali@example.com"
          value={form.email}
          onChange={set("email")}
          error={errors.email}
        />
        <PasswordField
          label="Password"
          autoComplete="new-password"
          hint={`At least ${PASSWORD_MIN} characters.`}
          value={form.password}
          onChange={set("password")}
          error={errors.password}
        />
        {alert && <FormAlert>{alert}</FormAlert>}
        <SubmitButton busy={busy} busyText="Creating your account…">
          Create account
        </SubmitButton>
        <p className="text-center text-[14px] text-muted-ink">
          By creating an account you agree to the{" "}
          <Link href="/terms" className="font-bold text-kandyan-red underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="font-bold text-kandyan-red underline">
            privacy policy
          </Link>
          .
        </p>
      </form>

      <p className="text-center text-[16px] text-muted-ink">
        Already have an account?{" "}
        <Link href={`/sign-in${qs}`} className="inline-flex min-h-11 items-center font-bold text-kandyan-red underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
