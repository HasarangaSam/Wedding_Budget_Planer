"use client";

import { useState, useTransition } from "react";
import { updateMyReminders } from "@/lib/actions/sharing";
import type { RemindersInput, ReminderKey } from "@/lib/validation/sharing";

const ROWS: { key: ReminderKey; label: string; help: string; editorsOnly?: boolean }[] = [
  { key: "payments", label: "Payment reminders", help: "Before, on the day, and if it's late", editorsOnly: true },
  { key: "digest", label: "Sunday week ahead", help: "What's due in the next 7 days and what was paid" },
  { key: "budgetAlerts", label: "Over-plan alerts", help: "When a category is booked over its plan, once a month", editorsOnly: true },
  { key: "missingProof", label: "Receipt nudges", help: "A few days after a payment with no receipt", editorsOnly: true },
  { key: "milestones", label: "Countdown notes", help: "180, 100, 30 and 7 days before the wedding" },
];

function Switch({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className={`flex h-8 w-14 flex-none items-center rounded-full p-1 transition-colors disabled:opacity-40 ${on ? "justify-end bg-betel-green" : "justify-start bg-gold-line-strong"}`}
    >
      <span className="size-6 rounded-full bg-white shadow" />
    </button>
  );
}

/** Your own emails for this wedding. Saves on every tap. */
export function ReminderSettings({
  weddingId,
  initial,
  canEdit,
  email,
  reminderDays,
}: {
  weddingId: string;
  initial: RemindersInput;
  canEdit: boolean;
  email: string;
  reminderDays: number[];
}) {
  const before = reminderDays.map((d) => (d === 1 ? "1 day" : `${d} days`)).join(", ").replace(/, ([^,]*)$/, " and $1");
  const [prefs, setPrefs] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  function save(next: RemindersInput) {
    const prev = prefs;
    setPrefs(next);
    start(async () => {
      const res = await updateMyReminders(weddingId, next);
      if (!res.ok) {
        setPrefs(prev);
        setMsg({ ok: false, text: res.error });
      } else setMsg({ ok: true, text: res.data.message });
    });
  }

  return (
    <div className="flex flex-col gap-1">
      <p className="mb-2 text-[15px] text-muted-ink">
        Emails go to <b className="break-all text-ink">{email}</b> at about 7:30 in the morning, never late at night, and at most one a day.
      </p>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b border-gold-line pb-3">
        <span className="flex flex-col">
          <b>All emails</b>
          <span className="text-[13px] text-muted-ink">{prefs.allOff ? "Off: you won't get any reminder emails" : "On"}</span>
        </span>
        <Switch on={!prefs.allOff} label="All emails" onChange={(v) => save({ ...prefs, allOff: !v })} disabled={pending} />
      </div>
      {ROWS.filter((r) => canEdit || !r.editorsOnly).map((r) => (
        <div key={r.key} className={`flex min-h-14 items-center justify-between gap-3 py-2 ${prefs.allOff ? "opacity-50" : ""}`}>
          <span className="flex min-w-0 flex-col">
            <b>{r.label}</b>
            <span className="text-[13px] text-muted-ink">{r.key === "payments" ? `${before} before, on the day, and if it's late` : r.help}</span>
          </span>
          <Switch on={!prefs.allOff && prefs[r.key]} label={r.label} disabled={pending || prefs.allOff} onChange={(v) => save({ ...prefs, [r.key]: v })} />
        </div>
      ))}
      {msg && (
        <p role="status" className={`mt-1 text-sm font-bold ${msg.ok ? "text-green-ink" : "text-amber-ink"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
