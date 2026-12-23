import "server-only";
import { render } from "react-email";
import { connectDb } from "@/lib/db";
import { sendMail } from "@/lib/email/send";
import { EmailLog } from "@/lib/models";

export type Outcome = "sent" | "skipped" | "failed";

type Delivery = {
  /** Describes the decision, not the attempt: the same key is never sent twice. */
  key: string;
  type: "daily" | "invite" | "password-reset";
  to: string;
  subject: string;
  email: React.ReactElement;
  weddingId?: string;
  userId?: string;
  refId?: string;
  items?: string[];
  headers?: Record<string, string>;
};

const isDuplicateKey = (e: unknown) => typeof e === "object" && e !== null && (e as { code?: number }).code === 11000;

/**
 * Send an email at most once (CLAUDE.md rule 6): write the emailLog row as "queued" first
 * (its unique key rejects repeats), then send, then mark "sent" or "failed".
 * A row left "queued" (the process died mid-send) is never resent.
 */
export async function deliver(d: Delivery): Promise<Outcome> {
  await connectDb();
  try {
    await EmailLog.create({
      idempotencyKey: d.key,
      type: d.type,
      to: d.to,
      weddingId: d.weddingId,
      userId: d.userId,
      refId: d.refId,
      items: d.items?.length ? d.items : undefined,
      status: "queued",
    });
  } catch (e) {
    if (isDuplicateKey(e)) return "skipped";
    throw e;
  }
  try {
    const [html, text] = await Promise.all([render(d.email), render(d.email, { plainText: true })]);
    const { id } = await sendMail({ to: d.to, subject: d.subject, html, text, headers: d.headers });
    await EmailLog.updateOne({ idempotencyKey: d.key }, { $set: { status: "sent", messageId: id, sentAt: new Date() } });
    return "sent";
  } catch (e) {
    // Keep the error short and free of addresses or links.
    const error = (e instanceof Error ? e.message : String(e)).replace(/\S+@\S+/g, "<email>").slice(0, 300);
    await EmailLog.updateOne({ idempotencyKey: d.key }, { $set: { status: "failed", error } });
    return "failed";
  }
}

/** Base URL for links in emails. */
export function appUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");
}
