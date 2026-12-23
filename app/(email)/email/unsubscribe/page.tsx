import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { readUnsubscribe } from "@/lib/reminders/email-links";
import { ConfirmButton } from "../ConfirmButton";

export const metadata: Metadata = { title: "Email settings", robots: { index: false } };

/** From the footer of every reminder email. Opening it changes nothing; Confirm does. */
export default async function UnsubscribePage(props: PageProps<"/email/unsubscribe">) {
  const { t } = await props.searchParams;
  const token = typeof t === "string" ? t : undefined;
  const view = await readUnsubscribe(token);

  if (view.state === "invalid") {
    return (
      <AuthShell image="/images/mate-oops.webp" imageAlt="Mate the elephant looking puzzled" title="Hmm, this link isn't right" intro="You can change your emails any time in Settings in the app.">
        <Link href="/home" className="inline-flex min-h-12 items-center justify-center rounded-full bg-kandyan-red px-6 font-bold text-white no-underline">
          Open MangalaMate
        </Link>
      </AuthShell>
    );
  }
  const all = view.kind === "all";
  const doneText = all ? `Done. No more emails about ${view.names}'s wedding.` : "Done. No more payment reminders. You'll still get the Sunday week ahead if it's on.";
  return (
    <AuthShell
      image="/images/mate-bell.png"
      imageAlt="Mate the elephant with a bell"
      title={view.state === "done" ? "You're all set" : all ? "Stop all emails?" : "Stop payment reminders?"}
      intro={all ? `You won't get any reminder emails about ${view.names}'s wedding.` : `You won't get "payment due" emails about ${view.names}'s wedding.`}
    >
      {view.state === "done" ? (
        <p role="status" className="rounded-2xl bg-green-soft px-4 py-3 font-bold text-green-ink">
          {doneText}
        </p>
      ) : (
        <ConfirmButton token={token!} kind="unsub" label={all ? "Yes, stop all emails" : "Yes, stop payment reminders"} doneText={doneText} />
      )}
      <p className="text-sm text-muted-ink">
        Changed your mind? Turn emails back on in{" "}
        <Link href={`/w/${view.weddingId}/settings#reminders`} className="font-bold text-kandyan-red underline">
          Settings
        </Link>
        .
      </p>
    </AuthShell>
  );
}
