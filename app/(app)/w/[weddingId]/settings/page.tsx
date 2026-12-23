import type { Metadata } from "next";
import { SignOutButton } from "@/components/app/SignOutButton";
import { connectDb } from "@/lib/db";
import { formatDate } from "@/lib/dates";
import { getSharing } from "@/lib/data/sharing";
import { Attachment, Payment, Wedding, WeddingEvent } from "@/lib/models";
import { requireMember } from "@/lib/permissions";
import { canEdit, isOwner } from "@/lib/roles";
import { DeleteWedding } from "./DeleteWedding";
import { Payers } from "./Payers";
import { People } from "./People";
import { ReminderSettings } from "./ReminderSettings";
import { WeddingDetails } from "./WeddingDetails";

const plural = (n: number, one: string, many: string) => `${n.toLocaleString("en-LK")} ${n === 1 ? one : many}`;

export const metadata: Metadata = { title: "Settings" };

const ROLE = { owner: "Owner", editor: "Can edit", viewer: "Can view" } as const;

export default async function SettingsPage(props: PageProps<"/w/[weddingId]/settings">) {
  const { weddingId } = await props.params;
  const { user, member } = await requireMember(weddingId);
  const owner = isOwner(member.role);
  await connectDb();
  const [{ people, invites, prefs }, wedding, weddingDay, paymentCount, fileCount] = await Promise.all([
    getSharing(weddingId, user.id, owner),
    Wedding.findById(weddingId).select("coupleNames weddingDate guestEstimate reminderOffsets payers").lean(),
    WeddingEvent.findOne({ weddingId, kind: "wedding" }).select("_id").lean(),
    owner ? Payment.countDocuments({ weddingId, deletedAt: null }) : 0,
    owner ? Attachment.countDocuments({ weddingId, deletedAt: null }) : 0,
  ]);
  const reminderDays = wedding?.reminderOffsets?.length ? wedding.reminderOffsets : [7, 1];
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
          {owner && wedding && (
            <section aria-labelledby="details" className={card}>
              <h2 id="details" className="font-display text-[24px] font-bold text-ink">
                Wedding details
              </h2>
              <WeddingDetails
                weddingId={weddingId}
                initial={{ partnerA: wedding.coupleNames.partnerA, partnerB: wedding.coupleNames.partnerB, guests: wedding.guestEstimate ?? 0, reminderDays }}
                dateText={formatDate(wedding.weddingDate)}
                weddingEventHref={weddingDay ? `/w/${weddingId}/events/${String(weddingDay._id)}` : null}
              />
            </section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          <section id="reminders" aria-labelledby="emails" className={`${card} scroll-mt-4`}>
            <h2 id="emails" className="font-display text-[24px] font-bold text-ink">
              Your emails
            </h2>
            <ReminderSettings weddingId={weddingId} initial={prefs} canEdit={canEdit(member.role)} email={user.email} reminderDays={reminderDays} />
          </section>
          {owner && wedding && (
            <section aria-labelledby="payers" className={card}>
              <div className="flex flex-col gap-1">
                <h2 id="payers" className="font-display text-[24px] font-bold text-ink">
                  Who&apos;s paying
                </h2>
                <span className="text-[15px] text-muted-ink">Each payment is tagged with one of these, so you can see each side&apos;s share.</span>
              </div>
              <Payers weddingId={weddingId} initial={wedding.payers.map((p) => ({ key: p.key, label: p.label, color: p.color ?? undefined }))} />
            </section>
          )}
          {owner && (
            <section aria-labelledby="data" className={card}>
              <h2 id="data" className="font-display text-[24px] font-bold text-ink">
                Your data
              </h2>
              <div className="flex flex-col gap-2">
                <span className="text-[15px] text-muted-ink">Every expense, with dates, payers and events. Opens in Excel or Google Sheets.</span>
                <a href={`/api/export/${weddingId}`} download className="inline-flex min-h-11 w-fit items-center gap-2 rounded-full border-2 border-kandyan-red px-5 text-sm font-bold text-kandyan-red no-underline">
                  ↓ Download spreadsheet (CSV)
                </a>
              </div>
              <DeleteWedding weddingId={weddingId} summary={`${plural(paymentCount, "expense", "expenses")}, ${plural(fileCount, "receipt", "receipts")}, the vendors and events`} />
            </section>
          )}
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
