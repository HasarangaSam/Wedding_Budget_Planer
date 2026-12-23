"use client";

import { useState } from "react";
import { authClient } from "@/lib/auth-client";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "sent"; email: string } | { kind: "error"; message: string };

export function SignInForm({ next, googleEnabled }: { next: string; googleEnabled: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<State>({ kind: "idle" });

  async function sendLink(e: React.FormEvent) {
    e.preventDefault();
    const clean = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setState({ kind: "error", message: "That email doesn't look right. Please check it." });
      return;
    }
    setState({ kind: "sending" });
    const { error } = await authClient.signIn.magicLink({ email: clean, callbackURL: next });
    if (error) setState({ kind: "error", message: "We couldn't send the link just now. Please try again in a minute." });
    else setState({ kind: "sent", email: clean });
  }

  if (state.kind === "sent") {
    return (
      <div role="status" className="flex flex-col gap-2 rounded-card border border-gold-line bg-white p-5 shadow-gold">
        <b className="text-lg">Check your email 💌</b>
        <p className="leading-relaxed text-muted-ink">
          We sent a sign-in link to <b className="text-ink">{state.email}</b>. It works for 15 minutes.
        </p>
        <button
          type="button"
          onClick={() => setState({ kind: "idle" })}
          className="min-h-11 self-start font-bold text-kandyan-red underline"
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={sendLink} className="flex flex-col gap-3" noValidate>
        <label htmlFor="email" className="text-sm font-extrabold text-muted-ink">
          Your email
        </label>
        <input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="nimali@example.com"
          aria-invalid={state.kind === "error"}
          aria-describedby={state.kind === "error" ? "email-error" : undefined}
          className="min-h-12 rounded-2xl border-2 border-gold-line bg-white px-4 outline-none focus:border-antique-gold"
        />
        {state.kind === "error" && (
          <p id="email-error" role="alert" className="text-sm font-bold text-amber-ink">
            {state.message}
          </p>
        )}
        <button
          type="submit"
          disabled={state.kind === "sending"}
          className="min-h-12 rounded-full bg-kandyan-red px-6 text-[17px] font-bold text-white disabled:opacity-60"
        >
          {state.kind === "sending" ? "Sending…" : "Email me a sign-in link"}
        </button>
      </form>

      {googleEnabled && (
        <>
          <div className="flex items-center gap-3 text-sm font-bold text-muted-ink" aria-hidden="true">
            <span className="h-px flex-1 bg-gold-line" />
            or
            <span className="h-px flex-1 bg-gold-line" />
          </div>
          <button
            type="button"
            onClick={() => authClient.signIn.social({ provider: "google", callbackURL: next })}
            className="flex min-h-12 items-center justify-center gap-3 rounded-full border-2 border-gold-line-strong bg-white px-6 font-bold text-ink"
          >
            <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
              <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
              <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
            </svg>
            Continue with Google
          </button>
        </>
      )}
    </div>
  );
}
