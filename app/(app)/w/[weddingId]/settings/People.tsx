"use client";

import { useState, useTransition } from "react";
import { FormAlert } from "@/components/auth/fields";
import { Chip, ChipRow } from "@/components/ui/Chip";
import { changeRole, createInvite, removeMember, revokeInvite } from "@/lib/actions/sharing";
import { formatDate } from "@/lib/dates";
import type { InviteRow, PersonRow } from "@/lib/data/sharing";
import { INVITE_ROLES, SIDES } from "@/lib/validation/sharing";

const ROLE_LABEL = { owner: "Owner", editor: "Can edit", viewer: "Can view" } as const;
const sideLabel = (s: string | null) => SIDES.find((x) => x.value === s)?.label;

function PersonActions({ weddingId, p }: { weddingId: string; p: PersonRow }) {
  const [sure, setSure] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>) =>
    start(async () => {
      const res = await fn();
      setError(res.ok ? null : (res.error ?? "That didn't work."));
    });
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor={`role-${p.id}`}>
        What {p.name} can do
      </label>
      <select
        id={`role-${p.id}`}
        value={p.role}
        disabled={pending}
        onChange={(e) => run(() => changeRole(weddingId, p.id, e.target.value as "editor" | "viewer"))}
        className="min-h-11 rounded-full border-2 border-gold-line-strong bg-white px-3 text-sm font-bold"
      >
        <option value="editor">Can edit</option>
        <option value="viewer">Can view</option>
      </select>
      {sure ? (
        <>
          <button type="button" disabled={pending} onClick={() => run(() => removeMember(weddingId, p.id))} className="min-h-11 rounded-full bg-amber-ink px-4 text-sm font-bold text-white">
            Yes, remove
          </button>
          <button type="button" onClick={() => setSure(false)} className="min-h-11 rounded-full px-3 text-sm font-bold text-muted-ink underline">
            Keep
          </button>
        </>
      ) : (
        <button type="button" onClick={() => setSure(true)} className="min-h-11 rounded-full px-3 text-sm font-bold text-muted-ink underline">
          Remove
        </button>
      )}
      {error && <span className="basis-full text-sm font-bold text-amber-ink">{error}</span>}
    </div>
  );
}

function InviteForm({ weddingId }: { weddingId: string }) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"editor" | "viewer">("editor");
  const [side, setSide] = useState<string | undefined>(undefined);
  const [errors, setErrors] = useState<Partial<Record<string, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSent(null);
    start(async () => {
      const res = await createInvite(weddingId, { email, role, side });
      if (!res.ok) {
        setErrors(res.fields ?? {});
        setFormError(res.error);
        return;
      }
      setErrors({});
      setEmail("");
      setSent(res.data.message);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-3 rounded-[20px] bg-ivory p-4">
      <b className="text-[17px]">Invite someone</b>
      {formError && <FormAlert>{formError}</FormAlert>}
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-extrabold text-muted-ink">Their email</span>
        <input
          type="email"
          inputMode="email"
          autoComplete="off"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="e.g. kasun@gmail.com"
          aria-invalid={Boolean(errors.email)}
          className="min-h-12 rounded-2xl border-2 border-gold-line bg-white px-4 outline-none focus:border-antique-gold"
        />
        {errors.email && <span className="text-[13px] font-bold text-amber-ink">{errors.email}</span>}
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-extrabold text-muted-ink">They can</span>
        <div role="group" aria-label="What they can do" className="grid gap-2 sm:grid-cols-2">
          {INVITE_ROLES.map((r) => (
            <button
              key={r.value}
              type="button"
              aria-pressed={role === r.value}
              onClick={() => setRole(r.value)}
              className={`flex min-h-11 flex-col rounded-2xl border-2 px-3.5 py-2.5 text-left ${role === r.value ? "border-kandyan-red bg-white" : "border-gold-line bg-white/60"}`}
            >
              <b className={role === r.value ? "text-kandyan-red" : ""}>{r.label}</b>
              <span className="text-[13px] text-muted-ink">{r.help}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-extrabold text-muted-ink">Who are they? (optional)</span>
        <ChipRow label="Who are they">
          {SIDES.map((s) => (
            <Chip key={s.value} size="sm" pressed={side === s.value} onClick={() => setSide(side === s.value ? undefined : s.value)}>
              {s.label}
            </Chip>
          ))}
        </ChipRow>
      </div>
      {sent && (
        <p role="status" className="rounded-2xl bg-green-soft px-4 py-3 font-bold text-green-ink [animation:pop-in_320ms_var(--ease-out-soft)_both]">
          {sent} The link works for 7 days.
        </p>
      )}
      <button type="submit" disabled={pending} className="min-h-12 rounded-full bg-kandyan-red px-6 font-extrabold text-white disabled:opacity-60">
        {pending ? "Sending…" : "Send invite"}
      </button>
    </form>
  );
}

function RevokeButton({ weddingId, id }: { weddingId: string; id: string }) {
  const [pending, start] = useTransition();
  return (
    <button type="button" disabled={pending} onClick={() => start(async () => void (await revokeInvite(weddingId, id)))} className="min-h-11 rounded-full px-3 text-sm font-bold text-muted-ink underline">
      {pending ? "…" : "Cancel invite"}
    </button>
  );
}

/** Who's in this wedding. The owner can invite, change what people can do, and remove them. */
export function People({ weddingId, people, invites, isOwner }: { weddingId: string; people: PersonRow[]; invites: InviteRow[]; isOwner: boolean }) {
  return (
    <div className="flex flex-col gap-4">
      <ul className="stagger flex flex-col gap-2">
        {people.map((p) => (
          <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-gold-line bg-white p-3">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden="true" className="flex size-11 flex-none items-center justify-center rounded-full bg-sandal font-display text-lg font-bold text-kandyan-red">
                {p.name.charAt(0).toUpperCase()}
              </span>
              <span className="flex min-w-0 flex-col">
                <b className="truncate">
                  {p.name}
                  {p.isMe && <span className="font-normal text-muted-ink"> (you)</span>}
                </b>
                <span className="truncate text-[13px] text-muted-ink">{[ROLE_LABEL[p.role], sideLabel(p.side), p.email].filter(Boolean).join(" · ")}</span>
              </span>
            </div>
            {isOwner && p.role !== "owner" && !p.isMe && <PersonActions weddingId={weddingId} p={p} />}
          </li>
        ))}
        {invites.map((i) => (
          <li key={i.id} className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border-2 border-dashed border-gold-line-strong p-3">
            <span className="flex min-w-0 flex-col">
              <b className="truncate">{i.email}</b>
              <span className="text-[13px] text-gold-ink">
                Invited · {ROLE_LABEL[i.role]} · link works until {formatDate(i.expiresAt)}
              </span>
            </span>
            <RevokeButton weddingId={weddingId} id={i.id} />
          </li>
        ))}
      </ul>
      {isOwner ? <InviteForm weddingId={weddingId} /> : <p className="text-sm text-muted-ink">Only the owner can invite people or change what they can do.</p>}
    </div>
  );
}
