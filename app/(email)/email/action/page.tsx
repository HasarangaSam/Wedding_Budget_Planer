import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { Petals } from "@/components/ui/Petals";
import { readEmailAction, SNOOZE_FROM_EMAIL_DAYS } from "@/lib/reminders/email-links";
import { getSession } from "@/lib/session";
import { ConfirmButton } from "../ConfirmButton";

export const metadata: Metadata = { title: "Confirm", robots: { index: false } };

/** Opened from a reminder email. Shows what will happen; nothing changes until Confirm (rule 7). */
export default async function EmailActionPage(props: PageProps<"/email/action">) {
  const { t } = await props.searchParams;
  const token = typeof t === "string" ? t : undefined;
  const session = await getSession();
  const view = await readEmailAction(token, session?.user.id ?? null);
  const appLink = (
    <Link href="/home" className="inline-flex min-h-12 items-center justify-center rounded-full bg-kandyan-red px-6 font-bold text-white no-underline">
      Open MangalaMate
    </Link>
  );

  if (view.state === "invalid" || view.state === "gone" || view.state === "no-access" || view.state === "other-user") {
    const text = {
      invalid: "This link has expired or isn't complete. Links in reminder emails work for 7 days. You can do the same thing in the app.",
      gone: "That payment isn't there any more. It may have been removed.",
      "no-access": "You can't change payments in this wedding any more. Ask the couple if that's a mistake.",
      "other-user": `This link was for ${view.state === "other-user" && view.forName ? view.forName : "someone else"}. You're signed in as a different person, so we've left it alone.`,
    }[view.state];
    return (
      <AuthShell image="/images/mate-oops.webp" imageAlt="Mate the elephant looking puzzled" title="Hmm, not this time" intro={text}>
        {appLink}
      </AuthShell>
    );
  }

  const paid = view.action === "paid";
  const done = view.state === "done";
  return (
    <AuthShell
      image={paid ? "/images/mate-celebrate.webp" : "/images/mate-bell.png"}
      imageAlt="Mate the elephant"
      title={done ? (paid ? "It's paid!" : "Snoozed") : paid ? "Mark this as paid?" : `Snooze for ${SNOOZE_FROM_EMAIL_DAYS} days?`}
      intro={
        <>
          <b className="num">{view.amount}</b> · {view.what}
        </>
      }
    >
      {done ? (
        <div className="flex flex-col gap-4">
          <p role="status" className="relative rounded-2xl bg-green-soft px-4 py-3 font-bold text-green-ink [animation:pop-in_360ms_var(--ease-out-soft)_both]">
            {paid && (
              <span className="absolute top-1/2 left-6">
                <Petals count={10} spread={56} />
              </span>
            )}
            {view.doneNote}
          </p>
          {paid ? (
            <Link href={`/w/${view.weddingId}/receipts?add=${view.paymentId}`} className="inline-flex min-h-12 items-center justify-center rounded-full bg-kandyan-red px-6 font-bold text-white no-underline">
              Add the receipt
            </Link>
          ) : (
            appLink
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-[15px] text-muted-ink">
            {paid ? "We'll record it as paid today. You can add the receipt in the app after." : `No reminders for this payment until ${SNOOZE_FROM_EMAIL_DAYS} days from now. The due date stays the same.`}
          </p>
          <ConfirmButton
            token={token!}
            kind="action"
            label={paid ? "Yes, mark as paid" : "Yes, snooze it"}
            doneText={paid ? "Lovely! It's marked as paid." : `Snoozed. We'll remind you again in ${SNOOZE_FROM_EMAIL_DAYS} days.`}
            openHref={paid ? `/w/${view.weddingId}/receipts?add=${view.paymentId}` : `/w/${view.weddingId}/payments`}
          />
        </div>
      )}
    </AuthShell>
  );
}
