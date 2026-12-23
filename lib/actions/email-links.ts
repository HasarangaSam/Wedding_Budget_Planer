"use server";

import "server-only";
import { getSession } from "@/lib/session";
import { applyEmailAction, applyUnsubscribe } from "@/lib/reminders/email-links";

/** "Confirm" on the page an email's Mark as paid / Snooze link opens. */
export async function confirmEmailAction(token: string) {
  const session = await getSession();
  return applyEmailAction(token, session?.user.id ?? null);
}

/** "Confirm" on the unsubscribe page. */
export async function confirmUnsubscribe(token: string) {
  return applyUnsubscribe(token);
}
