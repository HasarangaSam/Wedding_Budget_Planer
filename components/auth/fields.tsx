"use client";

import { useId, useState } from "react";

const inputClass =
  "min-h-12 w-full rounded-2xl border-2 border-gold-line bg-white px-4 outline-none focus:border-antique-gold aria-[invalid=true]:border-amber-line";

type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, "id"> & { label: string; error?: string };

/** Labelled text input with its error message underneath. */
export function Field({ label, error, ...input }: InputProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-extrabold text-muted-ink">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="text-sm font-bold text-amber-ink">
          {error}
        </p>
      )}
    </div>
  );
}

/** Password input with a Show / Hide button (easier to type right on a phone). */
export function PasswordField({ label, error, hint, ...input }: InputProps & { hint?: string }) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const describedBy = [error && `${id}-error`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-extrabold text-muted-ink">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={`${inputClass} pr-20`}
          {...input}
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-pressed={shown}
          aria-label={shown ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-1 my-auto h-11 rounded-full px-3 text-sm font-extrabold text-kandyan-red"
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="text-sm text-muted-ink">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-sm font-bold text-amber-ink">
          {error}
        </p>
      )}
    </div>
  );
}

/** Whole-form message (wrong password, account exists, …). */
export function FormAlert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl border border-amber-line bg-amber-soft px-4 py-3 text-[15px] font-bold text-amber-ink">
      {children}
    </p>
  );
}

export function SubmitButton({ busy, children, busyText }: { busy: boolean; children: React.ReactNode; busyText: string }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="min-h-12 rounded-full bg-kandyan-red px-6 text-[17px] font-bold text-white disabled:opacity-60"
    >
      {busy ? busyText : children}
    </button>
  );
}
