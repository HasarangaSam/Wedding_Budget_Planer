"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, fieldErrors, PASSWORD_MIN, resetSchema, type FieldErrors } from "@/lib/validation/auth";
import { FormAlert, PasswordField, SubmitButton } from "@/components/auth/fields";

export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ password: "", confirm: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [alert, setAlert] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setAlert(null);
    const parsed = resetSchema.safeParse(form);
    if (!parsed.success) return setErrors(fieldErrors(parsed.error));
    setErrors({});
    setBusy(true);
    const { error } = await authClient.resetPassword({ newPassword: parsed.data.password, token });
    if (error) {
      setBusy(false);
      return setAlert(authErrorMessage(error.code, error.status));
    }
    router.replace("/sign-in?reset=done");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <PasswordField
        label="New password"
        autoComplete="new-password"
        hint={`At least ${PASSWORD_MIN} characters.`}
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        error={errors.password}
      />
      <PasswordField
        label="Type it again"
        autoComplete="new-password"
        value={form.confirm}
        onChange={(e) => setForm({ ...form, confirm: e.target.value })}
        error={errors.confirm}
      />
      {alert && <FormAlert>{alert}</FormAlert>}
      <SubmitButton busy={busy} busyText="Saving…">
        Save new password
      </SubmitButton>
    </form>
  );
}
