import type { Metadata } from "next";
import { ComingSoon } from "@/components/app/ComingSoon";
import { SignOutButton } from "@/components/app/SignOutButton";
import { requireMember } from "@/lib/permissions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage(props: PageProps<"/w/[weddingId]/settings">) {
  const { weddingId } = await props.params;
  const { user, member } = await requireMember(weddingId);
  return (
    <>
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border border-gold-line bg-white p-5 shadow-gold">
        <div className="flex min-w-0 flex-col">
          <span className="text-sm font-bold text-muted-ink">Signed in as</span>
          {user.name && <b>{user.name}</b>}
          <span className="break-all">{user.email}</span>
          <span className="text-sm text-muted-ink">Your role: {member.role}</span>
        </div>
        <SignOutButton />
      </section>
      <ComingSoon title="Settings" phase="Phases 4 and 5" image="/images/mate-bell.png">
        Wedding details, who&apos;s paying, &quot;++&quot; rates, family members, email reminders, export and delete.
      </ComingSoon>
    </>
  );
}
