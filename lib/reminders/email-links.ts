import "server-only";
import { revalidatePath } from "next/cache";
import { ObjectId } from "mongodb";
import { connectDb } from "@/lib/db";
import { addDays, formatDate, localDate } from "@/lib/dates";
import { formatLKR } from "@/lib/money";
import { logActivity, paymentLabel } from "@/lib/activity";
import { Member, Payment, Wedding } from "@/lib/models";
import { authDb } from "@/lib/mongo-client";
import { canEdit } from "@/lib/roles";
import { verifyToken, type ActionToken, type UnsubToken } from "@/lib/reminders/tokens";

export const SNOOZE_FROM_EMAIL_DAYS = 3;

const secret = () => process.env.EMAIL_ACTION_SECRET ?? "";

/** The page and the action get the view without the token payload. */
function withoutToken(v: LinkView & { token?: ActionToken }): LinkView {
  const copy = { ...v };
  delete copy.token;
  return copy;
}

async function firstNameOf(userId: string) {
  if (!ObjectId.isValid(userId)) return null;
  const u = await authDb().collection("user").findOne({ _id: new ObjectId(userId) }, { projection: { firstName: 1, name: 1 } });
  return (u?.firstName as string | undefined) || (u?.name as string | undefined) || null;
}

export type LinkView =
  | { state: "invalid" }
  | { state: "other-user"; forName: string | null }
  | { state: "no-access" }
  | { state: "gone" }
  | { state: "ready" | "done"; action: "paid" | "snooze"; amount: string; what: string; doneNote?: string; weddingId: string; paymentId: string };

/**
 * Read a "Mark as paid" / "Snooze" link. GET only reads (email scanners open every link);
 * the change happens in applyEmailAction() after the person taps Confirm.
 * The token is the permission for this one action; if someone else is signed in, we stop.
 */
export async function readEmailAction(t: string | undefined, sessionUserId: string | null): Promise<LinkView & { token?: ActionToken }> {
  const token = verifyToken(t, secret());
  if (!token || token.a === "unsub") return { state: "invalid" };
  if (sessionUserId && sessionUserId !== token.u) return { state: "other-user", forName: await firstNameOf(token.u) };
  await connectDb();
  const member = await Member.findOne({ weddingId: token.w, userId: token.u }).select("role").lean();
  if (!member || !canEdit(member.role)) return { state: "no-access" };
  const payment = await Payment.findOne({ _id: token.p, weddingId: token.w, deletedAt: null }).lean();
  if (!payment) return { state: "gone" };
  const what = await paymentLabel(payment);
  const base = { action: token.a, amount: formatLKR(payment.amountCents), what, weddingId: token.w, paymentId: token.p, token };
  if (payment.status === "paid") return { ...base, state: "done", action: "paid", doneNote: `Marked as paid on ${formatDate(payment.paidAt!)}.` };
  if (token.a === "snooze" && payment.snoozedUntil && payment.snoozedUntil > localDate()) {
    return { ...base, state: "done", doneNote: `No reminders until ${formatDate(payment.snoozedUntil)}. The due date stays the same.` };
  }
  return { ...base, state: "ready" };
}

/** Confirm (POST): check everything again, then change the payment. Using it twice is harmless. */
export async function applyEmailAction(t: string, sessionUserId: string | null): Promise<LinkView> {
  const view = await readEmailAction(t, sessionUserId);
  if (view.state !== "ready" || !view.token) return withoutToken(view);
  const { token } = view;
  if (token.a === "paid") {
    const payment = await Payment.findOneAndUpdate(
      { _id: token.p, weddingId: token.w, deletedAt: null, status: "planned" },
      { $set: { status: "paid", paidAt: localDate(), paidMarkedBy: token.u }, $unset: { snoozedUntil: 1 } },
    ).lean();
    if (payment) await logActivity(token.w, token.u, "payment.paid", { type: "payment", id: token.p, label: view.what }, payment.amountCents);
  } else {
    const until = addDays(localDate(), SNOOZE_FROM_EMAIL_DAYS);
    const payment = await Payment.findOneAndUpdate({ _id: token.p, weddingId: token.w, deletedAt: null, status: "planned" }, { $set: { snoozedUntil: until } }).lean();
    if (payment) await logActivity(token.w, token.u, "payment.snoozed", { type: "payment", id: token.p, label: view.what }, payment.amountCents);
  }
  revalidatePath(`/w/${token.w}`, "layout");
  return withoutToken(await readEmailAction(t, sessionUserId));
}

export type UnsubView = { state: "invalid" } | { state: "ready" | "done"; kind: UnsubToken["t"]; names: string; weddingId: string };

export async function readUnsubscribe(t: string | undefined): Promise<UnsubView> {
  const token = verifyToken(t, secret());
  if (!token || token.a !== "unsub") return { state: "invalid" };
  await connectDb();
  const [member, wedding] = await Promise.all([
    Member.findOne({ weddingId: token.w, userId: token.u }).select("reminders unsubscribedAllAt").lean(),
    Wedding.findById(token.w).select("coupleNames").lean(),
  ]);
  if (!member || !wedding) return { state: "invalid" };
  const done = token.t === "all" ? Boolean(member.unsubscribedAllAt) : member.reminders?.payments === false;
  return { state: done ? "done" : "ready", kind: token.t, names: `${wedding.coupleNames.partnerA} & ${wedding.coupleNames.partnerB}`, weddingId: token.w };
}

/** Only ever changes email settings, for the person and wedding in the token. */
export async function applyUnsubscribe(t: string | undefined): Promise<UnsubView> {
  const token = verifyToken(t, secret());
  if (!token || token.a !== "unsub") return { state: "invalid" };
  await connectDb();
  await Member.updateOne(
    { weddingId: token.w, userId: token.u },
    token.t === "all" ? { $set: { unsubscribedAllAt: new Date() } } : { $set: { "reminders.payments": false } },
  );
  return readUnsubscribe(t);
}
