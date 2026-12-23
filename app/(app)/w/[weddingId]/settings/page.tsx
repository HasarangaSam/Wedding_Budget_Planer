import type { Metadata } from "next";
import { SignOutButton } from "@/components/app/SignOutButton";
import { getSharing } from "@/lib/data/sharing";
import { requireMember } from "@/lib/permissions";
import { canEdit, isOwner } from "@/lib/roles";
import { People } from "./People";
import { ReminderSettings } from "./ReminderSettings";

export const metadata: Metadata = { title: "Settings" };

const ROLE = { owner: "Owner", editor: "Can edit", viewer: "Can view" } as const;

export default async function SettingsPage(props: PageProps<"/w/[weddingId]/settings">) {
  const { weddingId } = await props.params;
  const { user, member } = await requireMember(weddingId);
  const owner = isOwner(member.role);
  const { people, invites, prefs } = await getSharing(weddingId, user.id, owner);
  const card = "flex min-w-0 flex-col gap-4 rounded-card border border-gold-line bg-white p-5 shadow-gold sm:p-6";

  return (
    <>
      <h1 className="text-[34px] leading-tight sm:text-[40px]">Settings</h1>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-5">
          <section aria-labelledby="people" className={card}>
            <div className="flex flex-col gap-1">
              <h2 id="people" className="font-display text-[24px] font-bold text-ink">
                People
              </h2>
              <span className="text-[15px] text-muted-ink">Plan together: your partner, parents or a planner.</span>
            </div>
            <People weddingId={weddingId} people={people} invites={invites} isOwner={owner} />
          </section>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <section id="reminders" aria-labelledby="emails" className={`${card} scroll-mt-4`}>
            <h2 id="emails" className="font-display text-[24px] font-bold text-ink">
              Your emails
            </h2>
            <ReminderSettings weddingId={weddingId} initial={prefs} canEdit={canEdit(member.role)} email={user.email} />
          </section>
          <section aria-label="Account" className={`${card} flex-row flex-wrap items-center justify-between`}>
            <div className="flex min-w-0 flex-col">
              <span className="text-sm font-bold text-muted-ink">Signed in as</span>
              {user.name && <b>{user.name}</b>}
              <span className="break-all">{user.email}</span>
              <span className="text-sm text-muted-ink">In this wedding: {ROLE[member.role]}</span>
            </div>
            <SignOutButton />
          </section>
        </div>
      </div>
    </>
  );
}
