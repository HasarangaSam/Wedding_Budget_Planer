import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { connectDb } from "@/lib/db";
import { hashInviteToken, inviteState, looksLikeInviteToken, sameEmail } from "@/lib/invites";
import { Invite, Member, Wedding } from "@/lib/models";
import { getSession } from "@/lib/session";
import { AcceptInvite } from "./AcceptInvite";

export const metadata: Metadata = { title: "You're invited", robots: { index: false } };

const button = "inline-flex min-h-12 items-center justify-center rounded-full px-6 font-bold no-underline";

/** Opened from an invite email. Joining happens only after a tap (POST), signed in with the invited email. */
export default async function InvitePage(props: PageProps<"/invite/[token]">) {
  const { token } = await props.params;
  await connectDb();
  const invite = looksLikeInviteToken(token) ? await Invite.findOne({ tokenHash: hashInviteToken(token) }).lean() : null;
  const state = invite ? inviteState(invite) : "revoked";
  const wedding = invite ? await Wedding.findById(invite.weddingId).select("coupleNames").lean() : null;

  if (!invite || !wedding || state !== "ok") {
    return (
      <AuthShell image="/images/mate-oops.webp" imageAlt="Mate the elephant looking puzzled" title="This invite has expired" intro="Invite links work for 7 days and only once. Ask the couple to send a new one.">
        <Link href="/home" className={`${button} bg-kandyan-red text-white`}>
          Open MangalaMate
        </Link>
      </AuthShell>
    );
  }

  const names = `${wedding.coupleNames.partnerA} & ${wedding.coupleNames.partnerB}`;
  const can = invite.role === "editor" ? "add expenses, mark payments paid and upload receipts" : "see the budget, payments and receipts";
  const session = await getSession();
  const here = `/invite/${token}`;
  const already = session && (await Member.exists({ weddingId: invite.weddingId, userId: session.user.id }));

  return (
    <AuthShell image="/images/mate-celebrate.webp" imageAlt="Mate the elephant celebrating" title={`Join ${names}'s wedding`} intro={`You've been invited to ${can}.`}>
      {already ? (
        <Link href={`/w/${String(invite.weddingId)}`} className={`${button} bg-kandyan-red text-white`}>
          You&apos;re already in. Open the wedding
        </Link>
      ) : !session ? (
        <div className="flex flex-col gap-3">
          <p className="text-[15px] text-muted-ink">
            Sign in or create an account with <b className="break-all text-ink">{invite.email}</b>, then come back to this page.
          </p>
          <Link href={`/register?next=${encodeURIComponent(here)}`} className={`${button} bg-kandyan-red text-white`}>
            Create an account
          </Link>
          <Link href={`/sign-in?next=${encodeURIComponent(here)}`} className={`${button} border-2 border-kandyan-red text-kandyan-red`}>
            I already have one: sign in
          </Link>
        </div>
      ) : !sameEmail(invite.email, session.user.email) ? (
        <p role="alert" className="rounded-2xl border border-amber-line bg-amber-soft px-4 py-3 font-bold text-amber-ink">
          This invite is for {invite.email}, but you&apos;re signed in as {session.user.email}. Sign out and sign in with the invited email.
        </p>
      ) : (
        <AcceptInvite token={token} />
      )}
    </AuthShell>
  );
}
